export interface LegalSection {
  heading: string;
  paragraphs?: string[];
  list?: string[];
}

export interface LegalPageConfig {
  slug: string;
  title: string;
  updated: string;
  intro: string[];
  sections: LegalSection[];
}

const LAST_UPDATED = 'November 30, 2025';

export const LEGAL_PAGES: Record<string, LegalPageConfig> = {
  '/about': {
    slug: '/about',
    title: 'About FaceStyle.fun',
    updated: LAST_UPDATED,
    intro: [
      'FaceStyle.fun is an AI-powered virtual styling studio that lets you test hairstyles, beards, accessories, and backgrounds in seconds.',
      'We are a small product and design team building a privacy-first try-on experience for everyday users, creators, and stylists.',
      'Images are processed for your session only; we do not sell, share, or reuse uploaded photos.',
      'Our goal is to remove guesswork before a salon visit or content shoot by giving you realistic previews and clear guidance.',
    ],
    sections: [
      {
        heading: 'What makes FaceStyle.fun different',
        list: [
          'Private-by-design processing so your personal images stay secure and under your control.',
          'Styling presets tuned for real faces and mobile lighting instead of generic AI filters.',
          'Fast try-ons with layered looks, so you can mix hair, accessories, and backgrounds without re-uploading.',
          'Clear policies and responsive support so you always know how your data is handled.',
        ],
      },
      {
        heading: 'How we build and review styles',
        paragraphs: [
          'Every preset goes through visual QA on multiple face shapes, skin tones, and lighting conditions to avoid artifacts.',
          'We prioritize mobile performance and clear UX cues so first-time visitors know exactly what to do.',
        ],
        list: [
          'User feedback rounds guide which categories we expand next.',
          'We test before/after clarity so previews feel useful, not gimmicky.',
          'Accessibility checks ensure readable contrast, keyboard navigation, and touch targets.',
        ],
      },
      {
        heading: 'Privacy and safety you can rely on',
        paragraphs: [
          'We process uploads only for your session. You decide what to save or delete.',
          'Cookie and analytics choices are clearly explained, and non-essential tracking can be declined.',
        ],
        list: [
          'Image history can be cleared from inside the app.',
          'No sale of personal data or training on your photos.',
          'Support responds within 24-48 hours for privacy or account questions.',
        ],
      },
      {
        heading: 'Roadmap and community',
        paragraphs: [
          'We share upcoming presets, UI experiments, and style drops with early adopters before they go live.',
          'Join our community to vote on new looks and get early credits when we launch updates.',
        ],
        list: [
          'Participate in Discord polls for the next preset themes.',
          'Get early access to new filters and side-by-side comparison tools.',
          'Contribute real-world salon tips we can turn into guided presets.',
        ],
      },
    ],
  },
  '/how-to-use': {
    slug: '/how-to-use',
    title: 'How to Use FaceStyle.fun',
    updated: LAST_UPDATED,
    intro: [
      'FaceStyle.fun is an AI-powered face styling studio that lets you try new hairstyles, accessories, and photo enhancements instantly.',
      'Follow this quick guide to explore every styling option, understand the workflow, and see what is coming next for the platform.',
    ],
    sections: [
      {
        heading: 'Key Styling Options',
        list: [
          'Hairstyles: Bob cut, ponytail, long and straight, pixie, shag, braids, updo, and seasonal drops.',
          'Beards and accessories: Fades, trims, sunglasses, necklaces, and other quick add-ons.',
          'Backgrounds: Professional, beach, city night, cafe, and other atmospheric scenes.',
          'Facial corrections: Brighten face, remove blemishes, whiten teeth, and reduce wrinkles.',
        ],
      },
      {
        heading: 'Prep your best photo',
        paragraphs: ['A well-lit, front-facing photo delivers the most realistic preview. Use this checklist:'],
        list: [
          'Use soft natural light or a window; avoid heavy backlight.',
          'Keep hair off the face if you plan to test bangs or sharp cuts.',
          'Look straight at the camera with a relaxed expression.',
          'Upload at least 1000px on the shortest side for crisp results.',
        ],
      },
      {
        heading: 'Create a look in minutes',
        list: [
          'Upload an image (drag and drop or tap to select). JPG and PNG up to 10MB are supported.',
          'Pick hairstyles, sunglasses, backgrounds, or corrections from each category. Layer them freely.',
          'Use the Generate button to preview the AI-enhanced result in seconds.',
          'Save or download from your Creation History to revisit, compare, or iterate later.',
        ],
      },
      {
        heading: 'Advanced controls',
        list: [
          'Hairstyle by reference: Upload a reference image to mirror its hairstyle on your photo.',
          'Custom adjustments: Add text-based prompts for makeup changes or detailed facial tweaks.',
          'Creation history: Automatically save every generated style so you can revisit or download later.',
          'Tier limits: Starter can layer up to two styles; Pro and Elite can layer unlimited presets per apply.',
        ],
      },
      {
        heading: 'Save, compare, and share safely',
        paragraphs: [
          'Use before/after comparisons to decide confidently before a salon visit or content shoot.',
          'If you share previews publicly, we recommend keeping a watermark so viewers know it is AI-assisted.',
        ],
        list: [
          'Download watermarked or clean outputs based on your plan.',
          'Clear old previews from history anytime to keep storage tidy.',
          'Use gallery view to show favorite looks side by side.',
        ],
      },
      {
        heading: 'Mobile and performance tips',
        paragraphs: ['FaceStyle.fun is mobile-first. For smoother runs on slower connections:'],
        list: [
          'Close unused tabs and pause downloads while generating.',
          'Use Wi-Fi where possible; LTE or 5G also works with smaller uploads.',
          'Install the PWA for faster reloads and offline-friendly assets.',
        ],
      },
    ],
  },
  '/contact': {
    slug: '/contact',
    title: 'Contact FaceStyle.fun',
    updated: LAST_UPDATED,
    intro: [
      'Have questions, partnership ideas, or need billing help?',
      'Reach us at support@facestyle.fun or through our Facebook Page.',
      'We typically reply within 24-48 hours on business days.',
      'We value your privacy and use your details only to respond to your request.',
    ],
    sections: [
      {
        heading: 'Ways to connect',
        list: [
          'Email: support@facestyle.fun (include screenshots or order IDs for faster help).',
          'Facebook: Send us a direct message on the FaceStyle.fun page.',
          'WhatsApp: Tap the in-app button to message us directly.',
          'Response window: We monitor inboxes daily and reply within 24-48 hours.',
        ],
      },
      {
        heading: 'Privacy-first support',
        paragraphs: [
          'Any details you share are used only to respond to your request and are never sold or passed to third parties.',
          'If you ask us to delete past conversations, we will honor that request unless we must retain them for legal reasons (for example, transaction records).',
        ],
      },
    ],
  },
  '/style-tips': {
    slug: '/style-tips',
    title: 'AI Styling Tips & Blog',
    updated: LAST_UPDATED,
    intro: [
      'Use these guides to squeeze the most value out of FaceStyle.fun before your next hair appointment or content shoot.',
      'Every tip below is based on repeated AI test runs plus feedback from stylists, barbers, and creators.',
    ],
    sections: [
      {
        heading: 'Face shape quick picks',
        paragraphs: ['We tested more than sixty looks on different face shapes to find styles that flatter without heavy retouching.'],
        list: [
          'Round: Layered long bob or textured shag to add vertical movement.',
          'Square: Side part with soft waves to soften angles.',
          'Oval: Most styles work; try bangs or bold accessories to frame the eyes.',
          'Heart: Curtain fringe or low ponytails to balance a broader forehead.',
          'Diamond: Mid-length cuts with volume at the crown to even proportions.',
        ],
      },
      {
        heading: 'Creator-friendly lighting and backgrounds',
        paragraphs: ['Great previews start with a clear reference. A few practical tips:'],
        list: [
          'Use natural or diffused lighting so your features are easy to detect.',
          'Avoid backlights that turn your face into a silhouette.',
          'Pick a simple background if you plan to test bold accessories.',
          'Upload at least 1000px on the shortest side for crisp results.',
        ],
      },
      {
        heading: 'Hair color and texture pointers',
        paragraphs: ['When experimenting with color in AI previews, keep these notes handy:'],
        list: [
          'Warm skin tones: caramel, copper, or honey highlights photograph well.',
          'Cool skin tones: ash brown, espresso, or cool black keep brightness balanced.',
          'Coarse or curly hair: add layered cuts to maintain volume without frizz.',
          'Fine hair: try soft layers and lighter shades for lift without over-thinning.',
        ],
      },
      {
        heading: 'Privacy and sharing checklist',
        paragraphs: [
          'FaceStyle.fun keeps your images private during processing. If you plan to share results publicly, consider these safeguards:',
        ],
        list: [
          'Use watermarked downloads when posting to social media.',
          'Avoid uploading private or sensitive backgrounds; crop if needed.',
          'Delete previews you no longer need from your Creation History.',
          'Never upload images of others without their explicit permission.',
        ],
      },
    ],
  },
  '/privacy-policy': {
    slug: '/privacy-policy',
    title: 'Privacy Policy',
    updated: LAST_UPDATED,
    intro: [
      'FaceStyle.fun ("we," "our," "us") operates the website https://facestyle.fun/ and related applications (the "Service"). We respect your privacy and are committed to protecting your personal information when you use FaceStyle.fun.',
    ],
    sections: [
      {
        heading: 'Information We Collect',
        list: [
          'Account information: Name, email address, and login details when you create an account.',
          'Payment data: Processed securely via third-party providers (for example, PayPal or Razorpay). We do not store card details.',
          'Usage data: Browser type, device information, and interactions with the app to improve performance.',
          'Uploaded media: Photos or images uploaded for generating hairstyles or styles are processed temporarily and are not stored permanently.',
        ],
      },
      {
        heading: 'How We Use Information',
        list: [
          'To provide, operate, and improve our services.',
          'To process transactions and deliver digital outputs.',
          'To communicate with you regarding updates, offers, and support.',
          'To detect fraud, secure accounts, and maintain service quality.',
        ],
      },
      {
        heading: 'Legal bases and retention',
        paragraphs: [
          'We process data based on consent, contract (to deliver the service), and legitimate interests (for security, fraud prevention, and analytics).',
          'Uploaded images are retained only for the duration of processing or until you save them to history. Payment and account data is retained as required by law.',
        ],
      },
      {
        heading: 'Image handling and deletion',
        paragraphs: [
          'Uploads are processed securely and removed after your session unless you choose to save them.',
          'You can delete saved images from your Creation History; this removes them from our active systems.',
        ],
        list: [
          'We do not train models on your personal photos.',
          'We do not sell or share your uploaded images with third parties.',
          'Support can help with deletion requests if you cannot access your account.',
        ],
      },
      {
        heading: 'Cookies, analytics, and ads',
        paragraphs: [
          'FaceStyle.fun uses first-party cookies and similar storage (localStorage, sessionStorage) to keep you signed in, remember preferences, and secure the Service.',
          'We may use analytics and advertising cookies to understand feature usage and to fund the service through advertising partners such as Google AdSense.',
          'Visitors in regions requiring consent will see a cookie banner to accept, reject, or customize non-essential cookies before they are set.',
        ],
        list: [
          'Use the cookie banner or on-site privacy settings to update analytics and advertising preferences.',
          'Clear your browser cookies or use in-browser controls (Chrome, Safari, Firefox, Edge) to remove stored identifiers.',
          'Manage or opt out of Google personalized ads via https://adssettings.google.com/ or industry tools like https://youradchoices.com/control.',
          'Even if you opt out, you may still see contextual ads that are less personalized.',
        ],
      },
      {
        heading: 'Third-party services',
        paragraphs: [
          'We use trusted providers such as PayPal, Razorpay, Supabase, and analytics or ad platforms to deliver payments, hosting, storage, and advertising.',
          'Information is shared only as needed to operate the Service and under appropriate safeguards.',
        ],
      },
      {
        heading: 'Email communications and anti-spam compliance',
        paragraphs: [
          'We collect emails to provide account access, onboarding tips, feature announcements, promotional credits, and service updates.',
          'Marketing emails are sent only with consent (where required) or legitimate interest, and every message includes a clear unsubscribe link.',
          'Transactional emails (password resets, receipts, security alerts) may still be sent even if you opt out of marketing because they are necessary to run your account.',
        ],
        list: [
          'Use the unsubscribe or manage preferences link in any marketing email to stop promotional messages.',
          'Contact support@facestyle.fun to withdraw consent, request deletion, or update communication preferences.',
          'If you reside in the EU/EEA, UK, Canada, California, or other regions with additional rights, you may request access, correction, objection, or restriction of your data.',
        ],
      },
      {
        heading: 'Data security',
        paragraphs: [
          'We use HTTPS encryption, access controls, and logging to protect personal data. Payment data is handled by PCI-compliant processors.',
          'No security program is perfect, but we review logs and apply patches promptly to reduce risk.',
        ],
      },
      {
        heading: 'Your rights and contact',
        paragraphs: [
          'You can request deletion of your data, opt out of marketing, or ask for a copy of the data we hold.',
          'Email: support@facestyle.fun',
        ],
      },
      {
        heading: "Children's privacy",
        paragraphs: [
          'FaceStyle.fun is not directed to children under 13 (or the minimum age in your region). We do not knowingly collect data from children.',
          'If you believe a child has provided personal data, contact us so we can delete it.',
        ],
      },
    ],
  },
  '/terms': {
    slug: '/terms',
    title: 'Terms and Conditions',
    updated: LAST_UPDATED,
    intro: [
      'By accessing or using FaceStyle.fun at https://facestyle.fun/, you agree to these Terms and Conditions.',
    ],
    sections: [
      {
        heading: 'Use of Service',
        list: [
          'You may use the Service only for lawful purposes and in accordance with these Terms.',
          'Do not misuse, copy, or resell outputs generated by the platform without permission where rights are restricted.',
          'Do not attempt to reverse engineer or bypass security controls.',
        ],
      },
      {
        heading: 'Eligibility and accounts',
        list: [
          'You are responsible for maintaining the confidentiality of your account credentials and for all activity under your account.',
          'We may suspend or terminate accounts for misuse, abuse, fraud, or violation of these terms.',
          'You must be of legal age in your jurisdiction to create an account.',
        ],
      },
      {
        heading: 'AI outputs and acceptable use',
        list: [
          'All software, content, and branding on FaceStyle.fun are our intellectual property.',
          'Outputs generated are for personal or commercial use unless restricted by specific presets or partner content.',
          'Do not upload images you do not have rights to use or that infringe on the rights of others.',
        ],
      },
      {
        heading: 'Payments and credits',
        list: [
          'Payments are processed through secure third parties such as PayPal or Razorpay.',
          'Pricing and credit packages are subject to change with notice.',
          'Taxes or fees may apply depending on your region.',
        ],
      },
      {
        heading: 'Refunds and cancellations',
        paragraphs: [
          'Digital outputs and credits are typically non-refundable once used. See our Cancellation and Refund Policy for details and eligibility.',
        ],
      },
      {
        heading: 'Disclaimers and limitation of liability',
        list: [
          'The Service is provided "as is" without warranties of any kind.',
          'We are not liable for losses or damages resulting from service interruptions, technical issues, or misuse beyond what is permitted by law.',
          'We do not guarantee the accuracy or suitability of AI-generated outputs for any specific purpose.',
        ],
      },
      {
        heading: 'Changes to the Service',
        paragraphs: [
          'We may update the Service, pricing, or these Terms over time. Material changes will be communicated through the site or email.',
        ],
      },
      {
        heading: 'Contact',
        paragraphs: ['For questions regarding these Terms and Conditions, reach us at support@facestyle.fun.'],
      },
    ],
  },
  '/cancellation-refund': {
    slug: '/cancellation-refund',
    title: 'Cancellation & Refund Policy',
    updated: LAST_UPDATED,
    intro: [
      'We want you to be confident when purchasing credits or services from FaceStyle.fun. This policy explains when cancellations or refunds may apply.',
    ],
    sections: [
      {
        heading: 'Digital products',
        paragraphs: [
          'Because FaceStyle.fun provides digital AI-generated outputs, we generally do not offer refunds once credits or services have been consumed.',
        ],
      },
      {
        heading: 'Eligibility for refund',
        list: [
          'You were charged but did not receive credits or access.',
          'A verified technical issue prevented delivery of your digital output.',
          'You were double-charged for the same transaction.',
          'A payment was made using a compromised account and verified as fraud by the provider.',
        ],
      },
      {
        heading: 'Cancellation',
        paragraphs: [
          'Subscriptions (if introduced in the future) may be canceled anytime from your account settings.',
          'Pre-purchased credits are non-transferable and non-refundable unless legally required or explicitly stated in a promotion.',
        ],
      },
      {
        heading: 'How to request a refund',
        paragraphs: [
          'Email billing@facestyle.fun with your order details so our support team can investigate.',
          'Include the email used for purchase, transaction ID, and a short description of the issue.',
          'Refund reviews typically take 3-5 business days. Approved refunds are issued through the original payment method.',
        ],
      },
    ],
  },
  '/shipping-delivery': {
    slug: '/shipping-delivery',
    title: 'Shipping & Delivery',
    updated: LAST_UPDATED,
    intro: ['FaceStyle.fun delivers AI-generated styling results digitally within the application.'],
    sections: [
      {
        heading: 'Digital delivery',
        paragraphs: ['You will receive your hairstyle or styling results instantly after successful payment and processing inside the app.'],
      },
      {
        heading: 'No physical shipping',
        paragraphs: ['We do not provide physical goods, so no shipping applies.'],
      },
      {
        heading: 'Delivery issues',
        paragraphs: ['If you encounter delays or errors in receiving digital outputs, please:'],
        list: [
          'Check your email or app dashboard for status updates.',
          'Contact support@facestyle.fun with your order details for assistance.',
          'If a credit was consumed but no output was delivered, include a screenshot so we can restore credits faster.',
        ],
      },
    ],
  },
};

export type LegalPath = keyof typeof LEGAL_PAGES;

export const LEGAL_LINKS: { label: string; path: LegalPath }[] = [
  { label: 'About', path: '/about' },
  { label: 'Contact', path: '/contact' },
  { label: 'How to Use', path: '/how-to-use' },
  { label: 'Privacy Policy', path: '/privacy-policy' },
  { label: 'Terms & Conditions', path: '/terms' },
  { label: 'Cancellation & Refund', path: '/cancellation-refund' },
  { label: 'Shipping & Delivery', path: '/shipping-delivery' },
];
