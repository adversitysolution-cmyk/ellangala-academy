import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import { certificateService } from '../services/certificateService';
import { ArrowLeft, RefreshCw, CheckCircle2, Loader2, Info } from 'lucide-react';
import '../styles/pages/events.css';

export default function CertificateBatchPage() {
  const { id, batchId } = useParams();
  const [state, setState] = useState(null);
  const [error, setError] = useState('');
  const timer = useRef(null);
  const failures = useRef(0);

  const stopPolling = () => {
    if (timer.current) { clearInterval(timer.current); timer.current = null; }
  };

  const poll = async () => {
    try {
      const res = await certificateService.getBatchProgress(batchId);
      failures.current = 0;
      setError('');
      setState(res);
      const { generated, failed, total } = res.progress;
      // total === 0: generation never queued any job (e.g. everyone already certified), nothing to wait for.
      if (total === 0 || generated + failed >= total) stopPolling();
    } catch (e) {
      setError(e.message || 'Could not load batch progress.');
      if (++failures.current >= 3) stopPolling(); // give up after 3 consecutive failures; user can reload
    }
  };

  useEffect(() => {
    poll();
    timer.current = setInterval(poll, 2500);
    return () => timer.current && clearInterval(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchId]);

  const retry = async () => {
    try {
      await certificateService.retryBatch(batchId);
      failures.current = 0;
      if (!timer.current) timer.current = setInterval(poll, 2500);
      poll();
    } catch (e) { setError(e.message || 'Retry failed.'); }
  };

  const p = state?.progress || { generated: 0, processing: 0, failed: 0, total: 0 };
  const done = p.generated + p.failed;
  const pct = p.total ? Math.round((done / p.total) * 100) : 0;
  const complete = p.total > 0 && done >= p.total;
  const empty = state && p.total === 0;

  return (
    <AdminLayout
      title="Certificate generation"
      subtitle={`Batch ${batchId}`}
      action={<Link to={`/admin/events/${id}/certificates`} className="admin-btn"><ArrowLeft size={15} /> Certificates</Link>}
    >
      <div className="admin-stack" style={{ maxWidth: 720 }}>
        {error && <div className="evc-alert evc-alert--error" role="alert">{error}</div>}

        <section className="admin-card">
          <div className="admin-card__body evf-fields">
            <div className="ctb-status">
              {empty
                ? <><Info size={20} className="ctb-status__icon" /> <span>No new certificates were generated. Everyone in the sheet already had one.</span></>
                : complete
                  ? <><CheckCircle2 size={20} className="ctb-status__icon is-ok" /> <span>Generation complete</span></>
                  : <><Loader2 size={20} className="ctb-status__icon spin-animation" /> <span>Generating certificates…</span></>}
            </div>

            <div className="ctb-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Progress">
              <span className={p.failed && complete ? 'has-failed' : ''} style={{ width: `${pct}%` }} />
            </div>
            <div className="ctb-nums">
              <span><strong>{p.generated}</strong> of {p.total} generated</span>
              {p.failed ? <span className="is-failed"><strong>{p.failed}</strong> failed</span> : null}
              {p.processing ? <span><strong>{p.processing}</strong> in queue</span> : null}
              <span className="ctb-pct">{pct}%</span>
            </div>
          </div>
          {(p.failed > 0 || complete) && (
            <div className="admin-card__footer" style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              {p.failed > 0 && (
                <button type="button" className="admin-btn" onClick={retry}>
                  <RefreshCw size={15} /> Retry {p.failed} failed
                </button>
              )}
              {complete && (
                <Link to={`/admin/events/${id}/certificates`} className="admin-btn admin-btn--primary">View certificates</Link>
              )}
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}
