import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { EVENT_CATEGORIES } from '../../features/events/data/eventSeedData';
import { Save, Plus, X, Upload, CheckCircle2 } from 'lucide-react';
import '../styles/pages/events.css';
import { uploadService } from '../services/uploadService';
import SocialMediaLinksEditor, { socialRowsError } from './SocialMediaLinksEditor';

const DESCRIPTION_QUILL_MODULES = {
  toolbar: [
    ['bold', 'italic', 'underline'],
    [{ align: [] }],
    ['clean']
  ]
};

// Events saved before the rich text editor was added store plain text with
// real line breaks. Quill parses its value as HTML, which would collapse
// those line breaks, so convert them to <br/> before handing it over.
function plainTextToEditorHtml(text) {
  if (!text) return '';
  const looksLikeHtml = /<\/?[a-z][\s\S]*>/i.test(text);
  return looksLikeHtml ? text : text.replace(/\n/g, '<br/>');
}

export default function EventForm({ initialData, onSubmit, isEditing = false }) {
  const navigate = useNavigate();

  const [title, setTitle] = useState(initialData?.title || '');
  const [slug, setSlug] = useState(initialData?.slug || '');
  const [subtitle, setSubtitle] = useState(initialData?.subtitle || initialData?.series || '');
  const [language, setLanguage] = useState(initialData?.language || '');
  const [duration, setDuration] = useState(initialData?.duration || '');
  const [perspective, setPerspective] = useState(initialData?.perspective || '');
  const [aboutProgram, setAboutProgram] = useState(initialData?.aboutProgram || '');
  const [heroTagline, setHeroTagline] = useState(initialData?.heroTagline || '');
  const [category, setCategory] = useState(initialData?.category || EVENT_CATEGORIES[0]);
  const [shortDescription, setShortDescription] = useState(initialData?.shortDescription || '');
  const [description, setDescription] = useState(plainTextToEditorHtml(initialData?.description));
  const [image, setImage] = useState(initialData?.image || '/assets/images/blog/blog-positive-psychology.png');
  const [socialMedia, setSocialMedia] = useState(
    (initialData?.socialMedia || []).map((m) => ({ url: m.url || '', caption: m.caption || '' }))
  );
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef(null);

  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setIsUploadingImage(true);
    try {
      const { url } = await uploadService.uploadImage(file);
      setImage(url);
    } catch (err) {
      setUploadError(err.message || 'Image upload failed.');
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const [date, setDate] = useState(initialData?.date || new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(initialData?.endDate || '');
  const [startTime, setStartTime] = useState(initialData?.startTime || '10:00');
  const [endTime, setEndTime] = useState(initialData?.endTime || '13:00');

  const [mode, setMode] = useState(initialData?.mode || 'Offline');
  const [venue, setVenue] = useState(initialData?.venue || 'Ellangala’s Academy');
  const [address, setAddress] = useState(initialData?.address || '');
  const [city, setCity] = useState(initialData?.city || 'Bengaluru');
  const [googleMeetLink, setGoogleMeetLink] = useState(initialData?.googleMeetLink || initialData?.meetingLink || '');

  const [organizer, setOrganizer] = useState(initialData?.organizer || 'Ellangala’s Academy');
  const [speaker, setSpeaker] = useState(initialData?.speaker || 'Dr. Naveen Ellangala');

  const [whoInput, setWhoInput] = useState('');
  const [whoIsItFor, setWhoIsItFor] = useState(initialData?.whoIsItFor || ['Parents', 'Educators']);

  const [highlightInput, setHighlightInput] = useState('');
  const [highlights, setHighlights] = useState(
    initialData?.highlights || ['Practical strategies for positive growth', 'Interactive Q&A session']
  );

  // One item per line; FAQs are "Question | Answer" per line.
  const toLines = (a) => (Array.isArray(a) ? a.join('\n') : '');
  const fromLines = (t) => t.split('\n').map((l) => l.trim()).filter(Boolean);
  const [whatYouWillLearn, setWhatYouWillLearn] = useState(toLines(initialData?.whatYouWillLearn));
  const [expectedOutcomes, setExpectedOutcomes] = useState(toLines(initialData?.expectedOutcomes));
  const [faqs, setFaqs] = useState((initialData?.faqs || []).map((f) => `${f.question} | ${f.answer}`).join('\n'));
  const [quote, setQuote] = useState(initialData?.quote || '');
  const [timeDisplay, setTimeDisplay] = useState(initialData?.timeDisplay || '');
  const [registrationNote, setRegistrationNote] = useState(initialData?.registrationNote || '');

  const [registrationOpen, setRegistrationOpen] = useState(
    initialData?.registrationOpen !== undefined ? initialData.registrationOpen : true
  );
  const [capacity, setCapacity] = useState(initialData?.capacity || '');
  const [priceType, setPriceType] = useState(initialData?.priceType || 'Free');
  const [price, setPrice] = useState(initialData?.price || '');
  const [razorpayLink, setRazorpayLink] = useState(initialData?.razorpayLink || initialData?.paymentLink || '');

  const [status, setStatus] = useState(initialData?.status || 'published');
  const [featured, setFeatured] = useState(initialData?.featured || false);
  const [toastMessage, setToastMessage] = useState('');

  // SEO Fields State
  const [seoTitle, setSeoTitle] = useState(initialData?.seo?.title || '');
  const [seoDescription, setSeoDescription] = useState(initialData?.seo?.description || '');
  const [seoImage, setSeoImage] = useState(initialData?.seo?.image || '');
  const [noindex, setNoindex] = useState(Boolean(initialData?.seo?.noindex));
  const [showSeoSection, setShowSeoSection] = useState(true);

  const handleAddWho = () => {
    if (whoInput.trim() && !whoIsItFor.includes(whoInput.trim())) {
      setWhoIsItFor([...whoIsItFor, whoInput.trim()]);
      setWhoInput('');
    }
  };

  const handleRemoveWho = (item) => {
    setWhoIsItFor(whoIsItFor.filter((w) => w !== item));
  };

  const handleAddHighlight = () => {
    if (highlightInput.trim() && !highlights.includes(highlightInput.trim())) {
      setHighlights([...highlights, highlightInput.trim()]);
      setHighlightInput('');
    }
  };

  const handleRemoveHighlight = (item) => {
    setHighlights(highlights.filter((h) => h !== item));
  };

  const handleSave = (targetStatus) => {
    const finalStatus = targetStatus || status;
    const socialError = socialRowsError(socialMedia);
    if (socialError) {
      alert(socialError);
      return;
    }

    const payload = {
      ...(initialData || {}),
      title,
      slug: slug.trim() || undefined,
      subtitle: subtitle || null,
      series: subtitle || initialData?.series || null,
      language: language || null,
      duration: duration || null,
      perspective: perspective || null,
      aboutProgram: aboutProgram || null,
      heroTagline: heroTagline || null,
      category,
      shortDescription,
      description,
      image,
      date,
      endDate: endDate || null,
      startTime,
      endTime,
      mode,
      venue: mode === 'Online' ? 'Online' : venue,
      address: mode === 'Online' ? '' : address,
      city: mode === 'Online' ? 'Online' : city,
      googleMeetLink: (mode === 'Online' || mode === 'Hybrid') ? googleMeetLink : '',
      meetingLink: (mode === 'Online' || mode === 'Hybrid') ? googleMeetLink : '',
      organizer,
      speaker,
      whoIsItFor,
      highlights,
      whatYouWillLearn: fromLines(whatYouWillLearn),
      expectedOutcomes: fromLines(expectedOutcomes),
      faqs: fromLines(faqs).map((l) => {
        const [question, ...rest] = l.split('|');
        return { question: question.trim(), answer: rest.join('|').trim() };
      }).filter((f) => f.question && f.answer),
      quote: quote || null,
      timeDisplay: timeDisplay || null,
      registrationNote: registrationNote || null,
      registrationOpen,
      capacity: capacity ? Number(capacity) : null,
      priceType,
      price: priceType === 'Paid' ? Number(price) : null,
      razorpayLink,
      paymentLink: razorpayLink,
      status: finalStatus,
      featured,
      socialMedia: socialMedia
        .filter((m) => m.url.trim())
        .map((m) => ({ url: m.url.trim(), caption: m.caption.trim() })),
      seo: {
        title: seoTitle,
        description: seoDescription,
        image: seoImage,
        noindex
      }
    };

    onSubmit(payload);

    setToastMessage('Event saved successfully!');
    setTimeout(() => setToastMessage(''), 3000);
  };

  const seoTitleLength = (seoTitle.trim() || title).length;
  const seoDescLength = (seoDescription.trim() || shortDescription).length;

  return (
    <div className="evf">
      {toastMessage && (
        <div className="evf-toast" role="status">
          <CheckCircle2 size={18} />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="admin-split evf-split">
        {/* ---------- Main column ---------- */}
        <div className="admin-stack">
          <section className="admin-card">
            <div className="admin-card__header">
              <div>
                <h2 className="admin-card__title">Basic information</h2>
                <div className="admin-card__sub">What the event is, shown at the top of its page.</div>
              </div>
            </div>
            <div className="admin-card__body evf-fields">
              <div className="evf-grid evf-grid--3-1">
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evf-title">Event title <span className="evf-req">*</span></label>
                  <input id="evf-title" type="text" required placeholder="e.g. Bhagavadgita for Meaningful Life"
                    value={title} onChange={(e) => setTitle(e.target.value)} className="admin-input" />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evf-category">Category <span className="evf-req">*</span></label>
                  <select id="evf-category" value={category} onChange={(e) => setCategory(e.target.value)} className="admin-select">
                    {EVENT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="evf-grid evf-grid--2-1-1">
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evf-subtitle">Subtitle / series</label>
                  <input id="evf-subtitle" type="text" placeholder="e.g. 5th Transformational Learning Series"
                    value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className="admin-input" />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evf-language">Language</label>
                  <input id="evf-language" type="text" placeholder="Kannada / English"
                    value={language} onChange={(e) => setLanguage(e.target.value)} className="admin-input" />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evf-duration">Duration</label>
                  <input id="evf-duration" type="text" placeholder="12 Days / 3 Hours"
                    value={duration} onChange={(e) => setDuration(e.target.value)} className="admin-input" />
                </div>
              </div>

              <div className="admin-form-group">
                <label className="admin-label" htmlFor="evf-short">Short description <span className="evf-req">*</span></label>
                <input id="evf-short" type="text" required placeholder="Brief 1–2 sentence overview of the event…"
                  value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} className="admin-input" />
              </div>

              <div className="admin-form-group">
                <label className="admin-label">Full description</label>
                <div className="evf-quill">
                  <ReactQuill
                    theme="snow"
                    value={description}
                    onChange={setDescription}
                    modules={DESCRIPTION_QUILL_MODULES}
                    placeholder="Detailed description of topics, schedule and takeaway learnings…"
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="admin-card">
            <div className="admin-card__header">
              <div>
                <h2 className="admin-card__title">Date &amp; location</h2>
                <div className="admin-card__sub">End date is used on certificates; leave it blank for a single-day event.</div>
              </div>
            </div>
            <div className="admin-card__body evf-fields">
              <div className="evf-grid evf-grid--4">
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evf-date">Start date <span className="evf-req">*</span></label>
                  <input id="evf-date" type="date" required value={date}
                    min={isEditing ? undefined : new Date().toLocaleDateString('en-CA')}
                    onChange={(e) => setDate(e.target.value)} className="admin-input" />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evf-enddate">End date</label>
                  <input id="evf-enddate" type="date" value={endDate} min={date}
                    onChange={(e) => setEndDate(e.target.value)} className="admin-input" />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evf-start">Start time <span className="evf-req">*</span></label>
                  <input id="evf-start" type="time" required value={startTime}
                    onChange={(e) => setStartTime(e.target.value)} className="admin-input" />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evf-end">End time <span className="evf-req">*</span></label>
                  <input id="evf-end" type="time" required value={endTime}
                    onChange={(e) => setEndTime(e.target.value)} className="admin-input" />
                </div>
              </div>

              <div className="admin-form-group">
                <label className="admin-label" htmlFor="evf-timedisplay">Time shown on the page</label>
                <input id="evf-timedisplay" type="text" placeholder="e.g. 6:00 AM – 7:00 AM IST" value={timeDisplay}
                  onChange={(e) => setTimeDisplay(e.target.value)} className="admin-input" />
                <span className="admin-hint">Optional. Overrides the start–end time on the public page.</span>
              </div>

              <div className="evf-grid evf-grid--3">
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evf-mode">Mode <span className="evf-req">*</span></label>
                  <select id="evf-mode" value={mode} onChange={(e) => setMode(e.target.value)} className="admin-select">
                    <option value="Offline">Offline (in person)</option>
                    <option value="Online">Online (live)</option>
                    <option value="Hybrid">Hybrid (in person + online)</option>
                  </select>
                </div>
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evf-city">City <span className="evf-req">*</span></label>
                  <input id="evf-city" type="text" placeholder="Bengaluru" value={city}
                    onChange={(e) => setCity(e.target.value)} className="admin-input" />
                </div>
                {mode !== 'Online' && (
                  <div className="admin-form-group">
                    <label className="admin-label" htmlFor="evf-venue">Venue</label>
                    <input id="evf-venue" type="text" placeholder="Ellangala’s Academy Auditorium" value={venue}
                      onChange={(e) => setVenue(e.target.value)} className="admin-input" />
                  </div>
                )}
              </div>

              {(mode === 'Online' || mode === 'Hybrid') && (
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evf-meet">Google Meet / live session link</label>
                  <input id="evf-meet" type="url" placeholder="https://meet.google.com/abc-defg-hij" value={googleMeetLink}
                    onChange={(e) => setGoogleMeetLink(e.target.value)} className="admin-input" />
                </div>
              )}
            </div>
          </section>

          <section className="admin-card">
            <div className="admin-card__header">
              <div>
                <h2 className="admin-card__title">Program content</h2>
                <div className="admin-card__sub">Lists take one item per line.</div>
              </div>
            </div>
            <div className="admin-card__body evf-fields">
              <div className="evf-grid evf-grid--2">
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evf-learn">What you will learn</label>
                  <textarea id="evf-learn" rows={5} value={whatYouWillLearn} onChange={(e) => setWhatYouWillLearn(e.target.value)} className="admin-textarea" />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evf-outcomes">Expected outcomes</label>
                  <textarea id="evf-outcomes" rows={5} value={expectedOutcomes} onChange={(e) => setExpectedOutcomes(e.target.value)} className="admin-textarea" />
                </div>
              </div>
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="evf-faqs">FAQs</label>
                <textarea id="evf-faqs" rows={5} value={faqs} onChange={(e) => setFaqs(e.target.value)} className="admin-textarea"
                  placeholder="Is it online? | Yes, on Google Meet." />
                <span className="admin-hint">One per line, as <strong>Question | Answer</strong>.</span>
              </div>
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="evf-quote">Quote</label>
                <textarea id="evf-quote" rows={2} value={quote} onChange={(e) => setQuote(e.target.value)} className="admin-textarea" />
              </div>

              <div className="evf-grid evf-grid--2">
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evf-who">Who is it for?</label>
                  <div className="evf-inline">
                    <input id="evf-who" type="text" placeholder="e.g. Working professionals" value={whoInput}
                      onChange={(e) => setWhoInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddWho(); } }}
                      className="admin-input" />
                    <button type="button" onClick={handleAddWho} className="admin-btn" aria-label="Add audience tag"><Plus size={16} /> Add</button>
                  </div>
                  {whoIsItFor.length > 0 && (
                    <div className="evf-tags">
                      {whoIsItFor.map((item) => (
                        <span key={item} className="admin-chip evf-tag">
                          {item}
                          <button type="button" onClick={() => handleRemoveWho(item)} aria-label={`Remove ${item}`}><X size={13} /></button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evf-highlight">Highlights</label>
                  <div className="evf-inline">
                    <input id="evf-highlight" type="text" placeholder="e.g. Guided Mind Gym session" value={highlightInput}
                      onChange={(e) => setHighlightInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddHighlight(); } }}
                      className="admin-input" />
                    <button type="button" onClick={handleAddHighlight} className="admin-btn" aria-label="Add highlight"><Plus size={16} /> Add</button>
                  </div>
                  {highlights.length > 0 && (
                    <ul className="evf-list">
                      {highlights.map((h) => (
                        <li key={h}>
                          <span>{h}</span>
                          <button type="button" onClick={() => handleRemoveHighlight(h)} aria-label={`Remove ${h}`}><X size={14} /></button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="admin-card">
            <div className="admin-card__header">
              <h2 className="admin-card__title">Social media &amp; promotion</h2>
            </div>
            <div className="admin-card__body">
              <SocialMediaLinksEditor rows={socialMedia} onChange={setSocialMedia} />
            </div>
          </section>

          <section className="admin-card">
            <button type="button" className="admin-card__header evf-collapse" onClick={() => setShowSeoSection(!showSeoSection)} aria-expanded={showSeoSection}>
              <div>
                <h2 className="admin-card__title">Search engine listing</h2>
                <div className="admin-card__sub">Title, description and image used by Google and when the link is shared.</div>
              </div>
              <span className="evf-collapse__toggle">{showSeoSection ? 'Hide' : 'Edit'}</span>
            </button>

            {showSeoSection && (
              <div className="admin-card__body evf-fields">
                <div className="evf-serp" aria-label="Google search preview">
                  <div className="evf-serp__url">ellangala.com › events › {initialData?.id || 'EVT-(assigned on save)'}</div>
                  <div className="evf-serp__title">
                    {seoTitle.trim() || (title ? `${title} | Ellangala’s Academy` : 'Event Title | Ellangala’s Academy')}
                  </div>
                  <div className="evf-serp__desc">
                    {seoDescription.trim() || shortDescription || 'Explore positive psychology and mind training event details.'}
                  </div>
                </div>

                <div className="admin-form-group">
                  <div className="evf-labelrow">
                    <label className="admin-label" htmlFor="evf-seotitle">SEO title</label>
                    <span className={`evf-count${seoTitleLength > 60 ? ' is-over' : ''}`}>{seoTitleLength} / 60</span>
                  </div>
                  <input id="evf-seotitle" type="text" placeholder="Leave empty to use the event title" value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)} className="admin-input" />
                  {seoTitleLength > 60 && <span className="evf-warn">May be cut off in search results.</span>}
                </div>

                <div className="admin-form-group">
                  <div className="evf-labelrow">
                    <label className="admin-label" htmlFor="evf-seodesc">Meta description</label>
                    <span className={`evf-count${seoDescLength > 160 ? ' is-over' : ''}`}>{seoDescLength} / 160</span>
                  </div>
                  <textarea id="evf-seodesc" rows={3} placeholder="Leave empty to use the short description" value={seoDescription}
                    onChange={(e) => setSeoDescription(e.target.value)} className="admin-textarea" />
                  {seoDescLength > 160 && <span className="evf-warn">May be cut off by search engines.</span>}
                </div>

                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evf-seoimg">Social / OpenGraph image URL</label>
                  <input id="evf-seoimg" type="text" placeholder="Leave empty to use the cover image" value={seoImage}
                    onChange={(e) => setSeoImage(e.target.value)} className="admin-input" />
                </div>

                <label className="evf-check evf-check--warn" htmlFor="event-noindex">
                  <input type="checkbox" id="event-noindex" checked={noindex} onChange={(e) => setNoindex(e.target.checked)} />
                  <span>Hide from search engines and the sitemap (noindex, nofollow)</span>
                </label>
              </div>
            )}
          </section>
        </div>

        {/* ---------- Side column ---------- */}
        <aside className="admin-stack evf-side">
          <section className="admin-card">
            <div className="admin-card__header">
              <h2 className="admin-card__title">Cover image</h2>
            </div>
            <div className="admin-card__body evf-fields">
              <div className="evf-cover">
                <img
                  src={image}
                  alt="Cover preview"
                  onError={(e) => { e.currentTarget.src = '/assets/images/blog/blog-positive-psychology.png'; }}
                />
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleImageFileChange}
                hidden
              />
              <button type="button" onClick={() => fileInputRef.current?.click()} disabled={isUploadingImage} className="admin-btn evf-full">
                <Upload size={15} /> {isUploadingImage ? 'Uploading…' : 'Upload image'}
              </button>
              {uploadError && <span className="evf-warn">{uploadError}</span>}
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="evf-image">Image path / URL <span className="evf-req">*</span></label>
                <input id="evf-image" type="text" required placeholder="/assets/images/blog/blog-positive-psychology.png"
                  value={image} onChange={(e) => setImage(e.target.value)} className="admin-input" />
                <span className="admin-hint">1200 × 675 px (16:9) works best.</span>
              </div>
            </div>
          </section>

          <section className="admin-card">
            <div className="admin-card__header">
              <h2 className="admin-card__title">Registration &amp; pricing</h2>
            </div>
            <div className="admin-card__body evf-fields">
              <div className="evf-grid evf-grid--2">
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evf-pricetype">Pricing <span className="evf-req">*</span></label>
                  <select id="evf-pricetype" value={priceType} onChange={(e) => setPriceType(e.target.value)} className="admin-select">
                    <option value="Free">Free</option>
                    <option value="Paid">Paid</option>
                    <option value="Enquiry Only">Enquiry only</option>
                  </select>
                </div>
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evf-capacity">Capacity</label>
                  <input id="evf-capacity" type="number" placeholder="e.g. 50" value={capacity}
                    onChange={(e) => setCapacity(e.target.value)} className="admin-input" />
                </div>
              </div>
              {priceType === 'Paid' && (
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evf-price">Ticket price (₹) <span className="evf-req">*</span></label>
                  <input id="evf-price" type="number" placeholder="499" value={price}
                    onChange={(e) => setPrice(e.target.value)} className="admin-input" />
                </div>
              )}
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="evf-pay">Razorpay / checkout link</label>
                <input id="evf-pay" type="url" placeholder="https://rzp.io/l/your-event-link" value={razorpayLink}
                  onChange={(e) => setRazorpayLink(e.target.value)} className="admin-input" />
              </div>
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="evf-regnote">Registration note</label>
                <input id="evf-regnote" type="text" value={registrationNote}
                  onChange={(e) => setRegistrationNote(e.target.value)} className="admin-input" />
                <span className="admin-hint">Shown under the register button.</span>
              </div>
            </div>
          </section>

          <section className="admin-card">
            <div className="admin-card__header">
              <h2 className="admin-card__title">Advanced</h2>
            </div>
            <div className="admin-card__body evf-fields">
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="evf-slug">Old URL slug</label>
                <input id="evf-slug" type="text" placeholder="e.g. how-to-be-happy" value={slug}
                  onChange={(e) => setSlug(e.target.value)} className="admin-input" />
                <span className="admin-hint">Optional. Public links use the event ID; old slug links keep working.</span>
              </div>
            </div>
          </section>
        </aside>
      </div>

      <div className="admin-savebar">
        <span className="admin-savebar__note">
          {isEditing ? `Currently ${status === 'published' ? 'published' : status}` : 'New event'}
        </span>
        <button type="button" className="admin-btn" onClick={() => navigate('/admin/events')}>Cancel</button>
        <button type="button" className="admin-btn" onClick={() => handleSave('draft')}>Save as draft</button>
        <button type="button" className="admin-btn admin-btn--primary" onClick={() => handleSave('published')}>
          <Save size={16} />
          <span>{isEditing ? 'Save & publish' : 'Publish event'}</span>
        </button>
      </div>
    </div>
  );
}
