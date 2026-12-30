/**
 * Bilingual help content for ⓘ icons across the app.
 * Shape: { title, hindi: { what, how[], note? }, english: { what, how[], note? } }
 */

function entry(title, hindi, english, links = null) {
    return links ? { title, hindi, english, links } : { title, hindi, english };
}

export const SEO_HELP = {
    overview: entry(
        'Site overview',
        {
            what: 'चयनित वेबसाइट की हेल्थ स्कोर और मुख्य एक्शन।',
            how: [
                'Scan again = दोबारा स्कैन।',
                'Build to-dos = आज की लिस्ट।',
                'नीचे टैब से Fix, Keywords, Grow खोलें।',
            ],
            note: null,
        },
        {
            what: 'Health score and primary actions for the selected site.',
            how: [
                'Scan again re-crawls the site.',
                'Build to-dos creates today’s checklist.',
                'Use the tabs below for Fix, Keywords, Grow, and more.',
            ],
            note: null,
        },
    ),
    fix: entry(
        'Problems to fix',
        {
            what: 'लाइव स्कैन से मिली SEO समस्याएँ — missing title, meta, noindex, ALT आदि।',
            how: [
                'Scan again चलाएँ।',
                'Critical इश्यू पहले ठीक करें।',
                'वेबसाइट पर बदलाव करें।',
                'फिर यहाँ Done दबाएँ।',
            ],
            note: 'यह चेकलिस्ट है — साइट अपने आप एडिट नहीं होती।',
        },
        {
            what: 'SEO issues from the live crawl — missing titles, metas, noindex, ALT text, and more.',
            how: [
                'Run Scan again.',
                'Fix critical issues first.',
                'Make the change on your website.',
                'Mark Done here when finished.',
            ],
            note: 'This is a checklist — it does not edit your site automatically.',
        },
    ),
    todos: entry(
        "Today's to-dos",
        {
            what: 'आज के काम की छोटी लिस्ट — स्कैन और keywords से बनती है।',
            how: ['Build to-dos दबाएँ।', 'काम पूरा करें।', 'Done दबाएँ।'],
            note: null,
        },
        {
            what: 'A short daily checklist built from scan issues and keywords.',
            how: ['Click Build to-dos.', 'Complete an item.', 'Mark Done.'],
            note: null,
        },
    ),
    keywords: entry(
        'Keywords',
        {
            what: 'जिन शब्दों पर आप Google पर रैंक चाहते हैं, उन्हें यहाँ जोड़कर पोजिशन और मेट्रिक्स ट्रैक करें।',
            how: [
                'Add keyword से शब्द जोड़ें।',
                'लोकल हो तो City भरें और Local चुनें।',
                'Refresh metrics = सर्च वॉल्यूम और difficulty।',
                'Update ranks = वर्तमान Google पोजिशन।',
            ],
            note: 'लाइव डेटा के लिए पेड प्लान + DataForSEO।',
        },
        {
            what: 'Track the search terms you want to rank for — position, volume, and difficulty.',
            how: [
                'Add a keyword.',
                'For local intent, set a city and mark Local.',
                'Refresh metrics for volume and difficulty.',
                'Update ranks for your current Google position.',
            ],
            note: 'Live data needs a paid plan and DataForSEO.',
        },
    ),
    backlinks: entry(
        'Backlinks',
        {
            what: 'बैकलिंक्स वो लिंक हैं जो दूसरी वेबसाइट्स से आपकी साइट पर आते हैं। अच्छे बैकलिंक्स SEO को मज़बूत बनाते हैं।',
            how: [
                'Sync बटन दबाएँ — सिस्टम DataForSEO से डेटा लाएगा।',
                'Total links = कितने लिंक मिले। Unique sites = कितनी अलग साइट्स से।',
                'नीचे लिस्ट में स्रोत साइट और anchor टेक्स्ट दिखेगा।',
            ],
            note: 'पेड प्लान और DataForSEO API कुंजियाँ आवश्यक हैं।',
        },
        {
            what: 'Backlinks are links from other websites to yours. Quality backlinks help SEO authority.',
            how: [
                'Click Sync to fetch data via DataForSEO.',
                'Total links = link count. Unique sites = referring domains.',
                'The list shows source domains and anchor text.',
            ],
            note: 'Requires a paid plan and DataForSEO API credentials.',
        },
    ),
    localPack: entry(
        'Google Maps ranking',
        {
            what: 'जब कोई आपके शहर में सर्च करता है, Google Maps की लिस्ट में आपका बिज़नेस किस नंबर पर दिखता है।',
            how: [
                'वो keyword लिखें जो ग्राहक सर्च करता है।',
                'City लिखें, जैसे Jaipur,India।',
                'Google पर दिखने वाला exact business name लिखें।',
                'Track this search दबाएँ, फिर Check rank से position देखें।',
            ],
            note: 'पेड प्लान और DataForSEO चाहिए। लिस्टिंग यहाँ से edit नहीं होती, सिर्फ rank दिखती है।',
        },
        {
            what: 'Shows where your business sits in Google Maps when someone searches that keyword in a city.',
            how: [
                'Enter the keyword customers search.',
                'Enter the city, for example Jaipur,India.',
                'Enter the exact business name shown on Google.',
                'Click Track this search, then Check rank.',
            ],
            note: 'Requires a paid plan and DataForSEO. This checks rank. It does not edit the Google listing.',
        },
    ),
    publish: entry(
        'Publish to WordPress',
        {
            what: 'ब्लॉग पोस्ट WordPress साइट पर भेजने के लिए (ड्राफ्ट → अप्रूव → पब्लिश)।',
            how: [
                'WordPress URL, username और Application Password से Connect करें।',
                'Topic से draft बनाएँ।',
                'Approve करें, फिर Publish।',
            ],
            note: 'केवल WordPress साइट्स के लिए। Next.js यहाँ कनेक्ट नहीं होता — बाकी SEO फिर भी चलता है।',
        },
        {
            what: 'Push blog posts to WordPress: draft → approve → publish.',
            how: [
                'Connect with WP URL, username, and application password.',
                'Create a draft from a topic.',
                'Approve, then publish.',
            ],
            note: 'WordPress only. Next.js is not supported here — the rest of SEO still works.',
        },
    ),
    siteMap: entry(
        'Site map',
        {
            what: 'क्रॉल के बाद पेजों का नक्शा — depth और orphan पेज।',
            how: [
                'Static crawl सामान्य HTML स्कैन है।',
                'JS crawl React/Next जैसी साइटों के लिए (पेड + Browserless)।',
                'orphan = कोई इंटरनल लिंक नहीं।',
            ],
            note: 'JS crawl के लिए पेड प्लान और BROWSERLESS_TOKEN चाहिए।',
        },
        {
            what: 'A map of crawled pages — depth and orphan pages.',
            how: [
                'Static crawl fetches normal HTML.',
                'JS crawl is for React/Next apps (paid + Browserless).',
                'Orphan pages have no internal links in.',
            ],
            note: 'JS crawl needs a paid plan and BROWSERLESS_TOKEN.',
        },
    ),
};

export const HELP = {
    today: entry(
        'Dashboard',
        {
            what: 'आपका डेली होम — SEO टास्क, सोशल पोस्ट, ब्रांड और रैंक एक जगह।',
            how: [
                'Generate today’s posts से AI ड्राफ्ट बनते हैं (अप्रूवल ज़रूरी)।',
                'SEO tasks पर Done दबाकर काम बंद करें।',
                'कार्ड्स पर क्लिक करके SEO, SMM, CRM आदि खोलें।',
            ],
            note: 'हर मॉड्यूल सक्रिय workspace पर स्कोप होता है।',
        },
        {
            what: 'Your daily home — SEO tasks, social posts, brand, and ranks in one place.',
            how: [
                'Generate today’s posts creates AI drafts (approval required).',
                'Mark SEO tasks Done when finished.',
                'Click the stat cards to open SEO, SMM, CRM, and more.',
            ],
            note: 'Everything is scoped to the active workspace.',
        },
    ),
    brand: entry(
        'Brand kits',
        {
            what: 'लोगो, रंग, फॉन्ट और CTA — एक बार सेट करें, SMM / Channels / AI में reuse हो।',
            how: [
                'नया kit बनाएँ या मौजूदा चुनें।',
                'Active वाला kit हर जगह इस्तेमाल होता है।',
                'रंग, फॉन्ट, लोगो, CTA और सोशल लिंक सेव करें।',
            ],
            note: 'एक बिज़नेस पर कई kits हो सकते हैं (जैसे त्योहार वाला लुक)।',
        },
        {
            what: 'Logo, colors, fonts, and CTA — set once, reuse in SMM, Channels, and AI.',
            how: [
                'Create a new kit or select an existing one.',
                'The Active kit is used across the product.',
                'Save colors, font, logo, CTA, and social links.',
            ],
            note: 'One business can have multiple kits (e.g. a festival look).',
        },
    ),
    media: entry(
        'Media library',
        {
            what: 'इमेज और फाइल्स का सेंट्रल स्टोर — फोल्डर और टैग से ऑर्गनाइज़।',
            how: [
                'फाइल अपलोड करें।',
                'Folder / tags लगाएँ।',
                'Copy URL से पोस्ट या कैंपेन में इस्तेमाल करें।',
            ],
            note: 'CDN URL उपलब्ध होने पर शेयर/एम्बेड आसान है।',
        },
        {
            what: 'Central store for images and files — organize with folders and tags.',
            how: [
                'Upload files.',
                'Add a folder and tags.',
                'Copy URL to use in posts or campaigns.',
            ],
            note: 'CDN URLs make sharing and embedding easy when available.',
        },
    ),
    social: entry(
        'SMM',
        {
            what: 'सोशल मीडिया पोस्ट बनाएँ — प्रॉम्प्ट से AI कैप्शन भर सकता है, फिर शेड्यूल / पब्लिश।',
            how: [
                'Compose खोलें और Write with AI में साफ़ प्रॉम्प्ट लिखें।',
                'Generate से title + caption भरें — industry / contact Settings से।',
                'Review करें, मीडिया जोड़ें, Draft सेव या शेड्यूल / पब्लिश करें।',
                'Queue टैब से आने वाले पोस्ट देखें।',
            ],
            note: 'गलत niche copy से बचने के लिए Settings → Workspace में सही industry सेट करें।',
        },
        {
            what: 'Create social posts — optionally fill caption from your prompt with AI, then schedule or publish.',
            how: [
                'Open Compose and write a clear prompt under Write with AI.',
                'Generate fills title + caption using Settings (industry, contact, CTA).',
                'Review, add media, then save draft or schedule / publish.',
                'Use Queue to review upcoming posts.',
            ],
            note: 'Set the correct industry in Settings → Workspace so AI stays on-topic.',
        },
    ),
    channels: entry(
        'Channels',
        {
            what: 'WhatsApp, Email और RCS के लिए टेम्पलेट और कैंपेन।',
            how: [
                'Message template बनाएँ (ब्रांड टोकन {{name}} आदि)।',
                'कैंपेन में ऑडियंस और चैनल चुनें।',
                'ड्राफ्ट सेव करें, फिर Send (पेड प्लान)।',
            ],
            note: 'लाइव सेंड के लिए Integrations में प्रोवाइडर और पेड प्लान चाहिए।',
        },
        {
            what: 'Templates and campaigns for WhatsApp, Email, and RCS.',
            how: [
                'Create a message template (brand tokens like {{name}}).',
                'Build a campaign with audience and channel.',
                'Save as draft, then Send (paid plan).',
            ],
            note: 'Live send needs a configured provider in Integrations and a paid plan.',
        },
    ),
    whatsapp: entry(
        'WhatsApp',
        {
            what: 'इनबाउंड चैट, टेम्पलेट्स और कैंपेन — एक जगह।',
            how: [
                'Conversations में रिप्लाई करें।',
                'Templates टैब में Meta/utility टेम्पलेट बनाएँ।',
                'Campaigns से बल्क मेसेज भेजें।',
            ],
            note: 'Meta webhook URL Integrations / docs के हिसाब से सेट करें। फ्री पर सेंड लॉक्ड।',
        },
        {
            what: 'Inbox, templates, and campaigns for WhatsApp in one place.',
            how: [
                'Reply from Conversations.',
                'Create Meta/utility templates under Templates.',
                'Send bulk messages from Campaigns.',
            ],
            note: 'Configure the Meta webhook URL for your workspace. Sending is locked on Free.',
        },
    ),
    whatsapp_setup: entry(
        'WhatsApp number',
        {
            what: 'यहाँ जो नंबर दोगे वह WhatsApp Business API / WABA के लिए है — मोबाइल पर सामान्य WhatsApp इंस्टॉल नहीं।',
            how: [
                'बिज़नेस नंबर + प्रोफ़ाइल सबमिट करें। Meta RankwayAI बनाकर कनेक्ट करेगा।',
                'Cloud API पर नंबर लगने के बाद वह आमतौर पर personal / WhatsApp Business मोबाइल ऐप पर एक साथ नहीं चलता।',
                'ग्राहक उसी नंबर पर मैसेज करेगा; जवाब RankwayAI प्लेटफ़ॉर्म से जाएगा — फ़ोन की WhatsApp ऐप से नहीं।',
            ],
            note: 'फ़ॉर्म का नंबर = API के लिए बिज़नेस WhatsApp। मोबाइल OTP से सामान्य WhatsApp रजिस्टर नहीं होता।',
        },
        {
            what: 'The number you enter here is for WhatsApp Business API / WABA — not a normal WhatsApp install on your phone.',
            how: [
                'Submit your business number and profile. RankwayAI creates and connects Meta for you.',
                'After the number is on Cloud API, it generally cannot be used on the personal or WhatsApp Business mobile app at the same time.',
                'Customers message that number; you reply from the RankwayAI platform — not from the phone WhatsApp app.',
            ],
            note: 'Form number = business WhatsApp for API. It is not OTP / normal WhatsApp registration on mobile.',
        },
    ),
    crm: entry(
        'CRM',
        {
            what: 'लीड्स का पाइपलाइन — New से Won/Lost तक।',
            how: [
                'Add lead से नाम / फोन / ईमेल भरें।',
                'स्टेज बटन से लीड आगे बढ़ाएँ।',
                'फनल और चैनल्स से आने वाले लीड्स भी यहाँ दिखते हैं।',
            ],
            note: null,
        },
        {
            what: 'A simple lead pipeline from New to Won / Lost.',
            how: [
                'Add a lead with name / phone / email.',
                'Move leads with the stage buttons.',
                'Leads from funnels and channels appear here too.',
            ],
            note: null,
        },
    ),
    funnels: entry(
        'Funnels',
        {
            what: 'सिंपल पब्लिक लैंडिंग पेज — फॉर्म लीड CRM में जाते हैं।',
            how: [
                'नाम, headline, CTA भरकर New funnel बनाएँ।',
                'Publish / लिंक शेयर करें।',
                'सबमिट हुए लीड्स CRM में देखें।',
            ],
            note: null,
        },
        {
            what: 'Simple public landing pages — form leads go into CRM.',
            how: [
                'Create a funnel with name, headline, and CTA.',
                'Publish and share the link.',
                'Review submitted leads in CRM.',
            ],
            note: null,
        },
    ),
    billing: entry(
        'Billing',
        {
            what: 'प्लान, यूसेज मीटर और AI क्रेडिट रिचार्ज।',
            how: [
                'Current plan और लिमिट्स देखें।',
                'Market (India / International) और monthly / yearly चुनें।',
                'प्लान चुनें या क्रेडिट पैक खरीदें।',
            ],
            note: 'पेमेंट गेटवे सेटअप के बिना डेव में प्लान सिलेक्ट टेस्ट मोड हो सकता है।',
        },
        {
            what: 'Plans, usage meters, and AI credit top-ups.',
            how: [
                'Review your current plan and limits.',
                'Pick market (India / International) and monthly / yearly.',
                'Select a plan or buy a credit pack.',
            ],
            note: 'Without a payment gateway, plan selection may run in test mode in development.',
        },
    ),
    settings: entry(
        'Settings',
        {
            what: 'Workspace configuration hub — providers, team, account, aur billing summary.',
            how: [
                'Providers = Social / WhatsApp / Email / RCS API keys।',
                'Workspace = switch, create, members invite।',
                'Account = profile aur password।',
                'Billing = current plan summary; full page pe upgrade/credits।',
            ],
            note: 'Pehle “Integrations” yahi providers tab hai।',
        },
        {
            what: 'Workspace configuration hub — providers, team, account, and billing summary.',
            how: [
                'Providers = Social / WhatsApp / Email / RCS API keys.',
                'Workspace = switch, create, invite members.',
                'Account = profile and password.',
                'Billing = plan summary; open full Billing for upgrades and credits.',
            ],
            note: 'What used to be Integrations lives under the Providers tab.',
        },
    ),
    integrations: entry(
        'Providers',
        {
            what: 'Social, WhatsApp/Email, RCS, aur Google SEO के API keys यहीं सेव होते हैं।',
            how: [
                'कैटेगरी चुनें (Social / Messaging / RCS / SEO).',
                'Configure दबाएँ → keys भरें → Enable on → Save.',
                'Email कार्ड पर Sign up / API key लिंक खोलें। ⓘ से पूरी गाइड पढ़ें।',
            ],
            note: 'Email/password यहाँ मत डालो। Client ID, Client secret, API key Google / Meta जैसे portals से आते हैं। Secrets encrypt रहते हैं।',
        },
        {
            what: 'API keys for Social, WhatsApp/Email, RCS, and Google SEO live here.',
            how: [
                'Pick a category (Social / Messaging / RCS / SEO).',
                'Click Configure → paste keys → Enable on → Save.',
                'On email cards, open the Sign up / API key links. Use ⓘ for the full guide.',
            ],
            note: 'Do not put your login email/password here. Use Client ID, Client secret, and API keys from Google / Meta portals. Secrets stay encrypted.',
        },
    ),
    workspaces: entry(
        'Workspaces',
        {
            what: 'टीम और क्लाइंट कॉन्टेक्स्ट — हर मॉड्यूल सक्रिय workspace पर चलता है।',
            how: [
                'Workspace बनाएँ या स्विच करें।',
                'Invite से टीम मेंबर जोड़ें और रोल दें।',
                'Owner/Admin ही मेंबर्स मैनेज कर सकते हैं।',
            ],
            note: null,
        },
        {
            what: 'Team and client context — every module scopes to the active workspace.',
            how: [
                'Create or switch workspaces.',
                'Invite teammates and assign a role.',
                'Only Owner/Admin can manage members.',
            ],
            note: null,
        },
    ),
    seo: entry(
        'SEO',
        {
            what: 'वेबसाइट स्कैन, इश्यू फिक्स, keywords, बैकलिंक्स और लोकल रैंक।',
            how: [
                'साइट जोड़ें और स्कैन चलाएँ।',
                'Fix टैब से समस्याएँ ठीक करें।',
                'Keywords / Grow से रैंक और बैकलिंक्स ट्रैक करें।',
            ],
            note: 'हर पैनल पर ⓘ दबाकर डिटेल मदद देखें।',
        },
        {
            what: 'Website scan, issue fixes, keywords, backlinks, and local rank.',
            how: [
                'Add a site and run a scan.',
                'Fix issues from the Fix tab.',
                'Track ranks and backlinks under Keywords / Grow.',
            ],
            note: 'Tap ⓘ on any panel for detailed help.',
        },
    ),
};

/** Per-provider “where do I get these keys?” guides */
export const PROVIDER_HELP = {
    google_gsc: entry(
        'Google Search Console keys',
        {
            what: 'SEO में “Connect GSC” के लिए Google OAuth Client ID और Client secret चाहिए। ये आपके लॉगिन ईमेल नहीं हैं।',
            how: [
                'https://console.cloud.google.com खोलें और प्रोजेक्ट बनाएँ / चुनें।',
                'APIs & Services → Library → “Google Search Console API” enable करें।',
                'APIs & Services → Credentials → Create credentials → OAuth client ID.',
                'Application type = Web application.',
                'Authorized redirect URIs में नीचे Settings में दिखने वाला exact callback URL paste करें (जैसे http://127.0.0.1:8000/seo/gsc/callback). localhost और 127.0.0.1 अलग हैं — जो browser में URL है वही डालो।',
                'Create के बाद Client ID (….apps.googleusercontent.com) और Client secret कॉपी करके यहाँ Paste करें।',
                'Enable this provider ON करें → Save.',
                'फिर SEO पेज पर वापस जाकर Connect GSC दबाएँ (Google login / अनुमति).',
            ],
            note: 'info@vibgyorsolution.com जैसी चीज़ Client ID नहीं है। Client ID Google Console से मिलता है और आमतौर पर .apps.googleusercontent.com पर खत्म होता है।',
        },
        {
            what: 'SEO “Connect GSC” needs a Google OAuth Client ID and Client secret — not your login email.',
            how: [
                'Open https://console.cloud.google.com and create/select a project.',
                'APIs & Services → Library → enable “Google Search Console API”.',
                'APIs & Services → Credentials → Create credentials → OAuth client ID.',
                'Choose Application type = Web application.',
                'Add the exact callback URL shown on Settings → Providers → Google Search Console (e.g. http://127.0.0.1:8000/seo/gsc/callback). localhost and 127.0.0.1 are different — use the host in your browser bar.',
                'Copy the Client ID (ends with .apps.googleusercontent.com) and Client secret into these fields.',
                'Turn Enable this provider ON → Save.',
                'Go back to SEO and click Connect GSC to finish Google consent.',
            ],
            note: 'Do not paste your app login email as Client ID. Real Client IDs come from Google Cloud and end with .apps.googleusercontent.com.',
        },
    ),
    google_pagespeed: entry(
        'PageSpeed Insights API key',
        {
            what: 'SEO में “Speed check” / Core Web Vitals के लिए Google PageSpeed Insights API key चाहिए।',
            how: [
                'https://console.cloud.google.com खोलें।',
                'APIs & Services → Library → “PageSpeed Insights API” enable करें।',
                'APIs & Services → Credentials → Create credentials → API key.',
                'API key कॉपी करके यहाँ Paste करें।',
                'Enable ON → Save.',
                'SEO पेज पर Speed check दबाएँ।',
            ],
            note: 'API key को restrict करना अच्छा है (HTTP referrers / PageSpeed Insights API only) ताकि दुरुपयोग न हो।',
        },
        {
            what: 'SEO “Speed check” needs a Google PageSpeed Insights API key.',
            how: [
                'Open https://console.cloud.google.com.',
                'APIs & Services → Library → enable “PageSpeed Insights API”.',
                'APIs & Services → Credentials → Create credentials → API key.',
                'Paste the API key here.',
                'Enable ON → Save.',
                'Return to SEO and click Speed check.',
            ],
            note: 'Restrict the key (HTTP referrers / PageSpeed Insights API only) so it cannot be abused.',
        },
    ),
    meta: entry(
        'Meta (Facebook / Instagram) keys',
        {
            what: 'Facebook / Instagram पोस्टिंग के लिए Meta Developer App की App ID और App secret।',
            how: [
                'https://developers.facebook.com पर ऐप बनाएँ।',
                'App settings → Basic से App ID और App secret कॉपी करें।',
                'यहाँ Paste → Enable → Save।',
            ],
            note: null,
        },
        {
            what: 'App ID and App secret from a Meta Developer app for Facebook / Instagram posting.',
            how: [
                'Create an app at https://developers.facebook.com.',
                'Copy App ID and App secret from App settings → Basic.',
                'Paste here → Enable → Save.',
            ],
            note: null,
        },
    ),
    linkedin: entry(
        'LinkedIn keys',
        {
            what: 'LinkedIn company page OAuth के लिए Client ID / Client secret।',
            how: [
                'https://www.linkedin.com/developers/apps पर ऐप बनाएँ।',
                'Auth tab से Client ID और Client secret लें।',
                'यहाँ Paste → Enable → Save।',
            ],
            note: null,
        },
        {
            what: 'LinkedIn OAuth Client ID and Client secret for company pages.',
            how: [
                'Create an app at https://www.linkedin.com/developers/apps.',
                'Copy Client ID and Client secret from the Auth tab.',
                'Paste here → Enable → Save.',
            ],
            note: null,
        },
    ),
    x: entry(
        'X (Twitter) keys',
        {
            what: 'X posting के लिए OAuth Client ID / Client secret।',
            how: [
                'https://developer.x.com पर प्रोजेक्ट / ऐप बनाएँ।',
                'Keys and tokens से Client ID और Client secret लें।',
                'यहाँ Paste → Enable → Save।',
            ],
            note: null,
        },
        {
            what: 'X OAuth Client ID and Client secret for posting.',
            how: [
                'Create a project/app at https://developer.x.com.',
                'Copy Client ID and Client secret from Keys and tokens.',
                'Paste here → Enable → Save.',
            ],
            note: null,
        },
    ),
    whatsapp_meta: entry(
        'WhatsApp Meta Cloud API',
        {
            what: 'Meta WhatsApp Cloud API से भेजने के लिए Phone Number ID, access token, verify token।',
            how: [
                'Meta Developer → WhatsApp → API Setup खोलें।',
                'Phone number ID और Temporary/Permanent access token कॉपी करें।',
                'Webhook verify token खुद कोई secret string चुनें।',
                'यहाँ भरें → Enable → Save।',
            ],
            note: null,
        },
        {
            what: 'Phone Number ID, access token, and verify token for Meta WhatsApp Cloud API.',
            how: [
                'Open Meta Developer → WhatsApp → API Setup.',
                'Copy Phone number ID and access token.',
                'Pick any secret string as webhook verify token.',
                'Paste here → Enable → Save.',
            ],
            note: null,
        },
    ),
    zavu: entry(
        'Zavu keys',
        {
            what: 'Zavu messaging API key (WhatsApp fallback / email helper).',
            how: [
                'अपने Zavu dashboard से API key लें।',
                'यहाँ Paste → Enable → Save।',
            ],
            note: null,
        },
        {
            what: 'Zavu messaging API key (WhatsApp fallback / email helper).',
            how: [
                'Copy the API key from your Zavu dashboard.',
                'Paste here → Enable → Save.',
            ],
            note: null,
        },
    ),
    smtp: entry(
        'Custom SMTP',
        {
            what: 'अपने मेल सर्वर से ईमेल भेजने की सेटिंग। Gmail, Amazon SES, Mailgun, या company mailbox चलता है। यहाँ API key नहीं, SMTP username और password लगता है।',
            how: [
                'Gmail: https://myaccount.google.com/apppasswords खोलें। 2-Step Verification चालू होनी चाहिए। App Password बनाएँ और वही Password में डालें।',
                'Gmail host smtp.gmail.com, port 587, encryption TLS, username आपका पूरा Gmail पता।',
                'Amazon SES: https://console.aws.amazon.com/ses/ पर SMTP credentials बनाएँ। Host और password वहीं से आते हैं।',
                'Mailgun: https://app.mailgun.com पर domain जोड़ें, फिर Sending → Domain settings → SMTP credentials से username और password लें।',
                'From email वही डालें जो उस SMTP अकाउंट से भेजने की अनुमति हो। Enable → Save।',
            ],
            note: 'Gmail का normal login password मत डालें। App Password 16 अक्षर का होता है।',
        },
        {
            what: 'SMTP settings for your own mail server: Gmail, Amazon SES, Mailgun, or a company mailbox. This card uses an SMTP username and password, not an API key.',
            how: [
                'Gmail: open https://myaccount.google.com/apppasswords. Turn on 2-Step Verification, create an App Password, and paste that as Password.',
                'Gmail host is smtp.gmail.com, port 587, encryption TLS, username is the full Gmail address.',
                'Amazon SES: create SMTP credentials at https://console.aws.amazon.com/ses/. Host and password come from that screen.',
                'Mailgun: add a domain at https://app.mailgun.com, then copy SMTP username and password from Sending → Domain settings → SMTP credentials.',
                'Use a From email that mailbox is allowed to send as. Enable → Save.',
            ],
            note: 'Do not paste a normal Gmail login password. An App Password is 16 characters.',
        },
        [
            { href: 'https://myaccount.google.com/apppasswords', en: 'Gmail App Password', hi: 'Gmail App Password' },
            { href: 'https://console.aws.amazon.com/ses/', en: 'Amazon SES', hi: 'Amazon SES' },
            { href: 'https://app.mailgun.com', en: 'Mailgun', hi: 'Mailgun' },
        ],
    ),
    brevo: entry(
        'Brevo Email',
        {
            what: 'Brevo से campaign ईमेल भेजने के लिए API key, verified sender email, और sender name चाहिए। Rankway SMTP key नहीं, API key इस्तेमाल करता है।',
            how: [
                'अकाउंट नहीं है तो https://onboarding.brevo.com/account/register पर free signup करें। ईमेल और फ़ोन verify करें।',
                'Sender बनाएँ: https://app.brevo.com/senders → Add a sender। From name और From email डालें, फिर उस ईमेल पर आया कोड verify करें।',
                'API key: https://app.brevo.com/settings/keys/api → Generate a new API key. नाम दें, Full या email भेजने वाली permission दें।',
                'Key सिर्फ उसी समय दिखती है। कॉपी करके यहाँ API key में पेस्ट करें।',
                'Verified sender email और Sender name वही डालें जो Brevo में verify है। Enable → Save।',
            ],
            note: 'SMTP key / Master Password मत डालें। IP block Activate तभी करें जब server IP whitelist में हो। पुरानी API key दोबारा कॉपी नहीं होती — खो जाए तो नई बनाएँ।',
        },
        {
            what: 'Brevo campaigns need an API key, a verified sender email, and a sender name. Rankway uses the API key, not the SMTP key.',
            how: [
                'No account yet? Sign up free at https://onboarding.brevo.com/account/register and verify email and phone.',
                'Create a sender at https://app.brevo.com/senders → Add a sender. Enter From name and From email, then verify the code sent to that address.',
                'API key: open https://app.brevo.com/settings/keys/api → Generate a new API key. Name it and allow email sending.',
                'The key is shown only once. Copy it and paste it into API key here.',
                'Use the same verified sender email and sender name. Enable → Save.',
            ],
            note: 'Do not paste the SMTP key or Master Password. Activate IP blocking only after the sending server IP is whitelisted. An existing API key cannot be copied again — create a new one if it is lost.',
        },
        [
            { href: 'https://onboarding.brevo.com/account/register', en: 'Sign up', hi: 'साइन अप' },
            { href: 'https://app.brevo.com/settings/keys/api', en: 'API keys', hi: 'API keys' },
            { href: 'https://app.brevo.com/senders', en: 'Senders', hi: 'Senders' },
        ],
    ),
    resend: entry(
        'Resend Email',
        {
            what: 'Resend से ईमेल भेजने के लिए API key और verified domain वाला sender email चाहिए। Sender name inbox में दिखने वाला नाम है।',
            how: [
                'अकाउंट नहीं है तो https://resend.com/signup पर signup करें।',
                'Domain verify करें: https://resend.com/domains → Add Domain। DNS में DKIM और SPF records डालें, फिर Verify करें।',
                'API key: https://resend.com/api-keys → Create API Key। Permission = Sending access। Key एक बार दिखती है, तुरंत कॉपी करें।',
                'Verified sender email उसी verified domain का होना चाहिए, जैसे sales@yourdomain.com।',
                'Sender name ब्रांड का नाम डालें। Enable → Save।',
            ],
            note: 'Resend में अलग से mailbox नहीं बनाना पड़ता। Domain verify होने के बाद उस domain का कोई भी पता From बन सकता है। API key दोबारा नहीं दिखती।',
        },
        {
            what: 'Resend needs an API key and a sender email on a verified domain. Sender name is the name shown in the inbox.',
            how: [
                'No account yet? Sign up at https://resend.com/signup.',
                'Verify a domain at https://resend.com/domains → Add Domain. Add the DKIM and SPF records, then click Verify.',
                'API key: open https://resend.com/api-keys → Create API Key. Choose Sending access. The key is shown once — copy it immediately.',
                'Verified sender email must be on that domain, for example sales@yourdomain.com.',
                'Enter the brand as Sender name. Enable → Save.',
            ],
            note: 'Resend does not require a separate mailbox. After the domain is verified, any address on that domain can be the sender. The API key cannot be viewed again.',
        },
        [
            { href: 'https://resend.com/signup', en: 'Sign up', hi: 'साइन अप' },
            { href: 'https://resend.com/api-keys', en: 'API keys', hi: 'API keys' },
            { href: 'https://resend.com/domains', en: 'Domains', hi: 'Domains' },
        ],
    ),
    mailersend: entry(
        'MailerSend Email',
        {
            what: 'MailerSend से ईमेल भेजने के लिए API token और verified domain वाला sender email चाहिए।',
            how: [
                'अकाउंट नहीं है तो https://accounts.mailersend.com/signup पर signup करें। ईमेल confirm करें। असली recipients पर भेजने से पहले account approval लग सकता है।',
                'Domain जोड़ें: https://app.mailersend.com/domains → Add domain। DNS records डालकर verify करें।',
                'API token: https://app.mailersend.com/developer-tools/api-tokens → Create new token। Email permission Full या Sending access दें।',
                'Expiry ज़रूर सेट करें। खाली छोड़ने पर token 24 घंटे में expire हो जाता है। Token एक बार दिखता है।',
                'Verified sender email उसी domain का डालें। Sender name ब्रांड का नाम। Enable → Save।',
            ],
            note: 'Token खो जाए या expire हो जाए तो नया बनाएँ। पुराना token दोबारा नहीं दिखता।',
        },
        {
            what: 'MailerSend needs an API token and a sender email on a verified domain.',
            how: [
                'No account yet? Sign up at https://accounts.mailersend.com/signup and confirm the email. Sending to real recipients can require account approval.',
                'Add a domain at https://app.mailersend.com/domains → Add domain. Paste the DNS records and verify.',
                'API token: open https://app.mailersend.com/developer-tools/api-tokens → Create new token. Give Email Full or Sending access.',
                'Set an expiry. If you leave it blank, the token expires in 24 hours. The token is shown once.',
                'Use a sender email on that domain and the brand as Sender name. Enable → Save.',
            ],
            note: 'If the token is lost or expired, create a new one. The old token cannot be viewed again.',
        },
        [
            { href: 'https://accounts.mailersend.com/signup', en: 'Sign up', hi: 'साइन अप' },
            { href: 'https://app.mailersend.com/developer-tools/api-tokens', en: 'API tokens', hi: 'API tokens' },
            { href: 'https://app.mailersend.com/domains', en: 'Domains', hi: 'Domains' },
        ],
    ),
    sender: entry(
        'Sender Email',
        {
            what: 'Sender.net से ईमेल भेजने के लिए API access token और verified domain वाला sender email चाहिए। Gmail या Yahoo पता sender नहीं बन सकता।',
            how: [
                'अकाउंट नहीं है तो https://auth.sender.net/register पर business ईमेल से free signup करें।',
                'Domain verify करें: https://app.sender.net पर Account settings → Domains → Add domain। Ownership confirm करें, फिर SPF, DKIM, DMARC records डालें।',
                'API token: https://app.sender.net/settings/tokens → Create API token। Validity = Forever चुनें। Token तुरंत कॉपी करें।',
                'Verified sender email उसी verified domain का होना चाहिए, जैसे sales@yourdomain.com।',
                'Sender name ब्रांड का नाम डालें। Enable → Save।',
            ],
            note: 'नया Sender अकाउंट review में जा सकता है। Suspended हो तो Sender support से reactivate करवाना पड़ता है। Token दोबारा नहीं दिखता।',
        },
        {
            what: 'Sender.net needs an API access token and a sender email on a verified domain. Gmail or Yahoo addresses cannot be the sender.',
            how: [
                'No account yet? Sign up free with a business email at https://auth.sender.net/register.',
                'Verify the domain in https://app.sender.net: Account settings → Domains → Add domain. Confirm ownership, then add the SPF, DKIM, and DMARC records.',
                'API token: open https://app.sender.net/settings/tokens → Create API token. Choose Forever and copy the token immediately.',
                'Verified sender email must be on that domain, for example sales@yourdomain.com.',
                'Enter the brand as Sender name. Enable → Save.',
            ],
            note: 'A new Sender account can go into review. If it is suspended, Sender support has to reactivate it. The token cannot be viewed again.',
        },
        [
            { href: 'https://auth.sender.net/register', en: 'Sign up', hi: 'साइन अप' },
            { href: 'https://app.sender.net/settings/tokens', en: 'API tokens', hi: 'API tokens' },
            { href: 'https://app.sender.net', en: 'Dashboard', hi: 'Dashboard' },
        ],
    ),
    jio: entry(
        'Jio RCS',
        {
            what: 'Jio RCS Business Messaging credentials (base URL, client id/secret, agent).',
            how: [
                'Jio business / RCS onboarding से credentials लें।',
                'यहाँ भरें → Enable → Save।',
            ],
            note: null,
        },
        {
            what: 'Jio RCS Business Messaging credentials (base URL, client id/secret, agent).',
            how: [
                'Get credentials from your Jio RCS onboarding.',
                'Paste here → Enable → Save.',
            ],
            note: null,
        },
    ),
    airtel: entry(
        'Airtel RCS',
        {
            what: 'Airtel RCS credentials।',
            how: [
                'Airtel RCS onboarding से keys लें।',
                'यहाँ भरें → Enable → Save।',
            ],
            note: null,
        },
        {
            what: 'Airtel RCS credentials.',
            how: [
                'Get keys from Airtel RCS onboarding.',
                'Paste here → Enable → Save.',
            ],
            note: null,
        },
    ),
    vi: entry(
        'Vi RCS',
        {
            what: 'Vi (Vodafone Idea) RCS credentials।',
            how: [
                'Vi RCS onboarding से keys लें।',
                'यहाँ भरें → Enable → Save।',
            ],
            note: null,
        },
        {
            what: 'Vi (Vodafone Idea) RCS credentials.',
            how: [
                'Get keys from Vi RCS onboarding.',
                'Paste here → Enable → Save.',
            ],
            note: null,
        },
    ),
};
