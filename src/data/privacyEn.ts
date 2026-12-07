import { quotedAppName } from '@/config/app';

// Keep the English sections in the same order as the Russian policy in app/privacy.tsx.
export const privacySectionsEn = [
  {
    title: '1. Controller and scope',
    paragraphs: [
      `This Privacy Policy applies to the ${quotedAppName} mobile app and its public web pages. ${quotedAppName} is a private space for two partners to share important dates, notes, wishes, photos and daily questions.`,
      `The data controller and developer of ${quotedAppName} is an individual who pays professional income tax as a self-employed person. You can contact the controller about privacy using the email address in the Contact section.`,
    ],
  },
  {
    title: '2. Data we process',
    bullets: [
      'Account data: email address, profile name, user ID and session data;',
      'Relationship data: pair membership, relationship start date, invitation code and technical information about joining spaces;',
      'Content you create: important dates and categories, completion records, notes and lists, wishes, descriptions, comments and selected photos;',
      'Daily questions: settings, confirmation of adult age for the category of intimate relationship questions, selected time, time zone, questions and user answers;',
      'Notifications: Expo push token and information needed by notification providers to deliver a message;',
      'Service emails: recipient address, email content for signup verification, account recovery or email changes, and technical delivery information;',
      'Local data: protected session, reminder settings and temporary note drafts;',
      'Technical information: infrastructure providers may process IP addresses, browser or device information, request time and outcome, installation IDs and error logs to keep the service secure and operational.',
    ],
  },
  {
    title: '3. Password, permissions and sensitive information',
    paragraphs: [
      `Your password is sent directly to Supabase Auth over a secure connection and processed by the authentication service. Neither ${quotedAppName} nor its developer receives your password in plain text.`,
      `When you add a photo, ${quotedAppName} opens the system file picker and receives only the image you select. The app does not request access to the camera, microphone, contacts or precise or approximate location.`,
      `${quotedAppName} offers an optional category of questions about intimacy in a relationship. It is available only to adults after separate confirmation and consent from both partners. You can turn it off; any intimate questions that have not yet been revealed will then be cancelled.`,
      `You decide what to write in a free-form answer. Questions in ${quotedAppName} do not require health information, political or religious views, nationality or other special categories of personal data. Please avoid including unnecessary personal information about yourself or others in your answers.`,
    ],
  },
  {
    title: '4. How we use data',
    bullets: [
      'To create accounts, sign users in, restore access and protect sessions;',
      'To send service emails for signup verification, account recovery and email changes;',
      'To synchronize the private space shared by a pair across devices;',
      'To store and display dates, notes, wishes, photos, comments and answers you create;',
      'To deliver local reminders and push notifications selected by the user;',
      'To respond to support requests, maintain security, prevent abuse and fix errors.',
    ],
  },
  {
    title: '5. Who can see data and who receives it',
    paragraphs: [
      'You and your connected partner can access content in your shared space. Before a daily answer is revealed, only its author can see it; it becomes visible to the partner after both have answered. Do not share your invitation code with others.',
      `Supabase provides authentication, the database, server functions and photo storage. Resend is the SMTP provider for Supabase Auth service emails and receives the recipient address, message content containing a service link and technical delivery results. Expo and Google Firebase Cloud Messaging issue push tokens and deliver Android notifications; Apple Push Notification service may participate in delivery on iOS. Cloudflare serves the public web pages of ${quotedAppName}.`,
      'These organizations act as service providers and receive only the information needed for their respective functions. The controller may also disclose data where required by applicable law or a valid request from an authorized authority.',
      'The controller has technical administrative access to the cloud project. This access is used only for support, security, troubleshooting, fulfilling a user request or complying with the law.',
    ],
  },
  {
    title: '6. Sale of data, advertising and analytics',
    paragraphs: [
      `${quotedAppName} does not sell or rent personal data, use it for third-party advertising or share it with ad networks. The current app version has no third-party advertising SDK, behavior analytics SDK or automatic crash reporting SDK.`,
      'Resend email open and link click tracking is not used. Only information necessary to send messages, prevent abuse and check delivery results is retained.',
      `${quotedAppName} does not collect IMEI, IMSI, SIM card serial numbers, Android Advertising ID or a list of apps installed on your device.`,
    ],
  },
  {
    title: '7. Storage and international processing',
    paragraphs: [
      `Primary data is stored in the Supabase region configured for this project. Supabase, Resend, Expo, Google, Apple and their providers may operate outside your country, so using ${quotedAppName} may involve international processing of data. Resend sends emails through the selected European region but stores service data, including message content and delivery logs, in the United States.`,
      'Data in the active database and file storage is retained while your account exists or as long as needed for the relevant feature. You can delete individual records in the app.',
      'After deletion, residual records may remain in automatic Supabase database backups for up to 7 days and in Supabase technical logs for up to 1 day, after which they are automatically removed. Uploaded photos are not included in database backups. Under the current Resend plan, service email and delivery records are kept for up to 30 days.',
    ],
  },
  {
    title: '8. How we protect data',
    paragraphs: [
      'Data is transferred between the app and cloud services over HTTPS using modern encryption. Access to a pair’s data is restricted through authentication, database access policies and server-side checks.',
      'Photos are stored privately and served to authorized members of the space through temporary links. On supported mobile devices, the session is stored in protected storage. Administrator access to infrastructure is limited to necessary work.',
      'No storage method eliminates all risk. If an incident is discovered, the controller will take reasonable steps to limit its impact and fulfill any notification duties under applicable law.',
    ],
  },
  {
    title: '9. Account and data deletion',
    paragraphs: [
      'You can delete your account in the app under More → Profile → Delete account and data. External instructions and a way to submit a request are available at https://duet.by/delete-account.',
      'When deletion is complete, your authentication account, profile, pair membership, push tokens, answers, dates you created, wishes, comments and photos you uploaded are deleted. Server sessions are ended. If you delete your account in the app, the local session, drafts and settings are cleared on that device.',
      'If you shared a space with a partner, your partner’s data is not deleted. Shared items without a clearly identified author may remain available to your partner until the relevant item or their account is deleted, but the link to your deleted account is removed. If there is no partner, your personal space is deleted entirely.',
      'Support requests are completed within 30 calendar days after account ownership is verified. Correspondence about the request is kept for another 30 days after completion, then deleted. Local drafts on other devices cannot be removed remotely; you can delete them by clearing the app’s data or uninstalling it from those devices.',
      'Residual records in database backups and technical logs are removed within the periods stated in section 7. If applicable law requires certain information to be retained for security, fraud prevention or a legal obligation, it is kept only for the legally required period; the controller will inform you.',
    ],
  },
  {
    title: '10. Payments',
    paragraphs: [
      `The current version of ${quotedAppName} does not accept payments or collect payment card numbers, bank account numbers or purchase history.`,
    ],
  },
  {
    title: '11. Your rights and choices',
    bullets: [
      'Ask how your data is processed and request access to it;',
      'Correct your name and content you created, or delete individual records;',
      'Withdraw device permissions and turn off notifications or the intimate question category;',
      'If you cannot access the app, request deletion of your account and related data by emailing support;',
      'Withdraw consent by turning off an optional feature or deleting your account;',
      'Contact the personal data protection authority in your country.',
    ],
  },
  {
    title: '12. Age restrictions and policy changes',
    paragraphs: [
      `${quotedAppName} is intended for users over 18. If you believe a minor has provided personal data to ${quotedAppName}, contact the controller. The information will be reviewed and deleted where appropriate.`,
      'This policy may be updated when features, providers or legal requirements change. The new version will be published on this page with a new date. Users may be notified of significant changes within the app.',
    ],
  },
] as const;
