// One source of truth for the <title> and meta description of the site's
// static pages, used by the server-rendered head (server/lib/pageMetadataResolver.js)
// and the client <SEO> component, so crawlers and Google's renderer see the
// same text. Before this, 38 pages had a different, often 60+ character title
// once JavaScript ran. Values are the server's titles as of 29 Dec 2026.
export const STATIC_PAGE_SEO = {
  "/": {
    title: "Positive Psychology & Mind Training | Ellangala’s Academy",
    description: "Explore Positive Psychology, mind training, MindGym, mentoring, workshops, and books by Dr. Naveen Ellangala for meaningful everyday living."
  },
  "/founder": {
    title: "Dr. Naveen Ellangala | Founder, Ellangala’s Academy",
    description: "Explore the biography, 16+ years of experience, publications, research, and mind training vision of Dr. Naveen Ellangala, Founder of Ellangala’s Academy."
  },
  "/about": {
    title: "Positive Psychology & Mind Training | About Us",
    description: "Learn about the mission, philosophy, and practical mind-training initiatives at Ellangala’s Academy founded by Dr. Naveen Ellangala."
  },
  "/positive-workshops": {
    title: "Positive Workshops in Bengaluru & Karnataka",
    description: "Interactive positive psychology, spiritual psychology, parenting, teaching, and workplace workshops by Dr. Naveen Ellangala across Bengaluru and Karnataka."
  },
  "/positive-mentoring": {
    title: "Positive Mentoring in Bengaluru & Online",
    description: "Tailored 1-on-1 positive mentoring for students, parents, educators, and professionals by Dr. Naveen Ellangala, in Bengaluru, Karnataka and online."
  },
  "/mindgym": {
    title: "Positive MindGym | Mind Training & Mental Fitness",
    description: "Daily mental fitness workouts, cognitive drills, emotional hygiene routines, and guided practice created by Dr. Naveen Ellangala."
  },
  "/mindgym/app": {
    title: "Positive MindGym App | Daily Mind Training & Coaching",
    description: "Free mind-training app for iOS & Android with guided breathwork, daily affirmations, and 1-on-1 coaching with Dr. Naveen Ellangala. Plans from ₹199/month."
  },
  "/resources": {
    title: "17 Published Books | Dr. Naveen Ellangala",
    description: "Explore 17 published books, workbooks, and affirmation card sets on Positive Psychology, Bhagavad Gita for daily life, and purposeful living."
  },
  "/videos": {
    title: "Videos & Keynote Talks | Dr. Naveen Ellangala",
    description: "Watch keynote talks, free masterclasses, and mind training lectures by Dr. Naveen Ellangala on wellness, positive psychology, and resilience."
  },
  "/meditation": {
    title: "Meditation & Mind Training Music | Ellangala’s Academy",
    description: "Explore uplifting and calming meditation audio, contemplative frequencies, and soothing compositions."
  },
  "/free-resources": {
    title: "Free Bhagavad Gita Workbook | Ellangala’s Academy",
    description: "Download the free Bhagavad Gita for a Meaningful Life workbook by Dr. Naveen Ellangala, in English and Kannada, blending spiritual wisdom with psychology."
  },
  "/events": {
    title: "Events & Live Mind Training Workshops | Ellangala’s Academy",
    description: "Discover upcoming interactive webinars, offline workshops, and training series conducted by Dr. Naveen Ellangala."
  },
  "/feed": {
    title: "Ellangala Feed | Daily Mind Training & Wisdom",
    description: "Explore daily positive psychology insights, guided mental workouts, life reflections, and interactive mind training discussions with Dr. Naveen Ellangala."
  },
  "/blog": {
    title: "Blog & Insights | Positive Psychology Articles",
    description: "Read insightful articles on mental fitness, parenting, emotional hygiene, mindfulness, and the intersection of Indian wisdom with modern psychology."
  },
  "/contact": {
    title: "Contact Us | Ellangala’s Academy",
    description: "Get in touch with Dr. Naveen Ellangala and the Ellangala’s Academy team for inquiries, workshop bookings, and program enrollments."
  },
  "/verify-certificate": {
    title: "Verify Certificate Authenticity | Ellangala’s Academy",
    description: "Official online verification portal for workshop and program completion certificates issued by Ellangala’s Academy."
  }
};
