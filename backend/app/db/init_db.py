import asyncio
import os
import secrets
from datetime import datetime
from sqlalchemy import select
from app.db.session import engine, AsyncSessionLocal, Base
from app.db.models import (
    AdminUser,
    Page,
    FAQ,
    SEOSettings,
    TrackingSettings,
    AdSlot,
    OverlaySettings,
    AuditLog
)
from app.services.admin_auth import hash_password


DEFAULT_ADMIN_USER = os.getenv("ADMIN_USERNAME", "admin")
DEFAULT_ADMIN_PASS = os.getenv("ADMIN_PASSWORD", "AdminPass123!")


PAGES_SEED_DATA = [
    {
        "slug": "home",
        "title": "SaveReel.pro - Free Video & Audio Downloader (MP4 & MP3)",
        "meta_description": "Fast, free online video downloader for YouTube, Shorts, TikTok, Instagram Reels, Pinterest, Facebook, and X. Save 1080p MP4 or 192kbps MP3.",
        "h1": "Universal Online Video & Audio Downloader (MP4 & MP3)",
        "intro": "Download public videos, clips, and audio tracks in high-definition MP4 or 192kbps MP3. Works seamlessly on iPhone, Android, Windows, and Mac.",
        "howto_steps": [
            {"title": "Copy Public Link", "description": "Copy the video URL from YouTube, TikTok, Instagram, Pinterest, Facebook, or X.", "icon": "Link"},
            {"title": "Paste URL Above", "description": "Paste the link into the search bar. SaveReel detects the platform automatically.", "icon": "Clipboard"},
            {"title": "Save MP4 or MP3", "description": "Select your desired quality (1080p Full HD, 720p, or MP3) and download instantly.", "icon": "Download"},
        ],
        "features": [
            {"title": "Zero Watermarks", "description": "Clean video extraction with no injected logos, timestamps, or app watermarks.", "icon": "Sparkles"},
            {"title": "Merged Audio Guarantee", "description": "Full HD 1080p MP4 videos are automatically merged with crystal-clear audio streams.", "icon": "Music"},
            {"title": "100% Free & Private", "description": "No account registration or software required. Your downloads are private and never logged.", "icon": "Shield"},
            {"title": "Lightning Fast", "description": "High-speed multi-threaded backend processes and downloads content within seconds.", "icon": "Zap"},
        ],
        "is_enabled": True,
        "noindex": False,
        "canonical_url": "https://savereel.pro/",
        "faqs": [
            {"question": "Is SaveReel completely free to use?", "answer": "Yes, SaveReel is 100% free with no hidden subscriptions, daily limits, or software installation requirements.", "is_global": True},
            {"question": "Do downloaded 1080p videos include audio?", "answer": "Yes. SaveReel automatically merges video and audio tracks via server-side ffmpeg processing, ensuring every HD video plays with audio.", "is_global": True},
            {"question": "Can I download videos on iPhone and Android?", "answer": "Yes. SaveReel runs directly inside mobile web browsers (Safari, Chrome, Firefox). On iOS, saved files can be sent directly to your Photos camera roll.", "is_global": True},
            {"question": "What platforms does SaveReel support?", "answer": "SaveReel supports YouTube (including Shorts), TikTok, Instagram Reels, Pinterest, Facebook, and X (Twitter).", "is_global": True},
        ]
    },
    {
        "slug": "youtube-video-downloader",
        "title": "YouTube Video Downloader - Free 1080p MP4 | SaveReel.pro",
        "meta_description": "Free YouTube Video Downloader. Save YouTube videos in 1080p, 720p Full HD MP4 or extract audio with zero ads or software install.",
        "h1": "Download YouTube Videos in Full HD 1080p & MP4",
        "intro": "Save your favorite YouTube videos, tutorials, and music clips in crisp 1080p Full HD MP4 or high-fidelity 192kbps MP3 audio with sound perfectly synced.",
        "howto_steps": [
            {"title": "Copy YouTube Link", "description": "Copy the video URL from the browser address bar or tap the Share button in the YouTube app.", "icon": "Link"},
            {"title": "Paste URL", "description": "Paste the link into the SaveReel box above and click Download.", "icon": "Clipboard"},
            {"title": "Choose 1080p or MP3", "description": "Select Full HD 1080p MP4 or high-bitrate MP3 audio and start your download immediately.", "icon": "Download"},
        ],
        "features": [
            {"title": "True 1080p & 4K Quality", "description": "Downloads the highest resolution available from the original video upload.", "icon": "Sparkles"},
            {"title": "Synced Audio Included", "description": "Guaranteed video and audio synchronization using ffmpeg merger.", "icon": "Music"},
            {"title": "No Software Required", "description": "Runs completely online in your web browser across desktop and mobile.", "icon": "Shield"},
            {"title": "Unlimited Downloads", "description": "No daily caps, bandwidth throttles, or forced waiting timers.", "icon": "Zap"},
        ],
        "is_enabled": True,
        "noindex": False,
        "canonical_url": "https://savereel.pro/youtube-video-downloader",
        "faqs": [
            {"question": "How can I download YouTube videos in 1080p with audio?", "answer": "Simply paste the YouTube video link above. SaveReel automatically fetches the 1080p video stream and merges the highest-quality audio track using ffmpeg so your file has perfect sound.", "is_global": False},
            {"question": "Why do some other YouTube downloaders produce silent videos?", "answer": "YouTube serves 1080p and higher video resolutions as separate video and audio streams. Without a merger like ffmpeg, other tools only download the video stream, resulting in silence. SaveReel automatically combines both streams.", "is_global": False},
            {"question": "Can I download YouTube videos on my phone?", "answer": "Yes. SaveReel is optimized for mobile browsers including Safari on iPhone and Chrome on Android without needing any app.", "is_global": False},
            {"question": "Is it safe and virus-free to download YouTube videos here?", "answer": "Yes. SaveReel has zero popups, zero malware, and does not require you to execute any executable files.", "is_global": False},
            {"question": "Can I extract only the audio as an MP3?", "answer": "Yes. Every YouTube video can be extracted directly as a standalone 192kbps MP3 audio file.", "is_global": False},
            {"question": "What is the maximum video length supported?", "answer": "SaveReel supports videos up to 60 minutes in duration.", "is_global": False},
        ]
    },
    {
        "slug": "youtube-shorts-downloader",
        "title": "YouTube Shorts Downloader - Free HD MP4 | SaveReel.pro",
        "meta_description": "Download YouTube Shorts in crisp 1080p Full HD MP4. Fast, free, mobile-friendly vertical video saver. No apps or sign-up needed.",
        "h1": "YouTube Shorts Downloader - Save Shorts in 1080p",
        "intro": "Download vertical YouTube Shorts directly to your iPhone or Android gallery in full 1080p HD without watermarks.",
        "howto_steps": [
            {"title": "Copy Shorts Link", "description": "Tap the Share button on any YouTube Short and choose Copy Link.", "icon": "Link"},
            {"title": "Paste URL", "description": "Paste the youtube.com/shorts/... link into the input box.", "icon": "Clipboard"},
            {"title": "Save to Gallery", "description": "Click Download to save the vertical MP4 file directly to your camera roll.", "icon": "Download"},
        ],
        "features": [
            {"title": "Vertical 9:16 Format", "description": "Preserves native full-screen vertical resolution for mobile displays.", "icon": "Sparkles"},
            {"title": "No Watermarks", "description": "Save clean video without logos or user handles stamped onto the footage.", "icon": "Shield"},
            {"title": "Save Audio Only", "description": "Extract trending background sounds and voiceovers as MP3 files.", "icon": "Music"},
            {"title": "Instant Mobile Download", "description": "Tap once to download directly into your device's photo gallery.", "icon": "Zap"},
        ],
        "is_enabled": True,
        "noindex": False,
        "canonical_url": "https://savereel.pro/youtube-shorts-downloader",
        "faqs": [
            {"question": "How do I download YouTube Shorts directly to my phone gallery?", "answer": "Copy the Short link from the YouTube app, paste it into SaveReel on Safari or Chrome, and tap Download. On iPhone, tap the Share icon in Safari and select 'Save Video' to add it to your Photos app.", "is_global": False},
            {"question": "Will there be a watermark on the downloaded YouTube Short?", "answer": "No. SaveReel retrieves the original high-resolution video stream directly from YouTube without adding watermarks.", "is_global": False},
            {"question": "Can I extract just the background music from a Short?", "answer": "Yes, select the MP3 audio option to download just the audio track.", "is_global": False},
            {"question": "Can I download Shorts in 1080p resolution?", "answer": "Yes, if the creator uploaded the Short in 1080p, SaveReel will download it in native 1080p.", "is_global": False},
            {"question": "Do I need to install any app to download Shorts?", "answer": "No apps or browser extensions are required. Everything works directly in your web browser.", "is_global": False},
            {"question": "Are there any limits on how many Shorts I can download?", "answer": "No, you can download as many public YouTube Shorts as you like completely free.", "is_global": False},
        ]
    },
    {
        "slug": "youtube-to-mp3",
        "title": "YouTube to MP3 Converter - Free Audio | SaveReel.pro",
        "meta_description": "Convert and download YouTube videos to high-quality 192kbps/320kbps MP3 audio. Free, fast conversion with zero spam or software install.",
        "h1": "YouTube to MP3 Converter - Extract High-Quality Audio",
        "intro": "Extract crystal-clear MP3 audio from any YouTube video, concert, podcast, or lecture in seconds with high fidelity.",
        "howto_steps": [
            {"title": "Copy Video URL", "description": "Copy the link of the YouTube video you want to convert to audio.", "icon": "Link"},
            {"title": "Paste URL", "description": "Paste the URL into SaveReel and choose MP3 audio format.", "icon": "Clipboard"},
            {"title": "Download Audio", "description": "Save your high-bitrate MP3 file ready for offline listening on any device.", "icon": "Download"},
        ],
        "features": [
            {"title": "High Bitrate 192kbps+", "description": "Encodes clean, crisp audio matching source master streams.", "icon": "Music"},
            {"title": "Universal Device Compatibility", "description": "MP3 files play seamlessly on iOS, Android, PC, Mac, and car systems.", "icon": "Sparkles"},
            {"title": "Fast Conversion", "description": "Direct ffmpeg audio extraction without lengthy server queues.", "icon": "Zap"},
            {"title": "Safe & Private", "description": "Zero spyware, malware, or popup redirects.", "icon": "Shield"},
        ],
        "is_enabled": True,
        "noindex": False,
        "canonical_url": "https://savereel.pro/youtube-to-mp3",
        "faqs": [
            {"question": "What audio quality can I expect from YouTube to MP3?", "answer": "SaveReel extracts audio at 192kbps, which matches the highest fidelity audio stream encoded on YouTube servers.", "is_global": False},
            {"question": "Can I convert YouTube music videos on iPhone?", "answer": "Yes, paste the link in Safari, tap Download MP3, and save the file to your Files or Music app.", "is_global": False},
            {"question": "Is converting YouTube to MP3 safe?", "answer": "Yes. SaveReel operates securely via HTTPS without executable files or adware.", "is_global": False},
            {"question": "Can I download podcast and lecture audio?", "answer": "Yes. Any public YouTube video up to 60 minutes can be converted into an MP3 file.", "is_global": False},
            {"question": "Do I need an account to convert videos?", "answer": "No account or registration is required.", "is_global": False},
            {"question": "Is there an M4A option available?", "answer": "Yes, SaveReel also supports original AAC/M4A audio container downloads.", "is_global": False},
        ]
    },
    {
        "slug": "tiktok-video-downloader",
        "title": "TikTok Downloader Without Watermark (HD) | SaveReel.pro",
        "meta_description": "Free TikTok video downloader without watermark. Save clean HD 1080p MP4 videos or extract MP3 audio. Fast, safe, and works on all mobile devices.",
        "h1": "TikTok Downloader Without Watermark - Save HD MP4",
        "intro": "Download TikTok videos without the bouncing watermark or username handle. Save clean 1080p MP4 video and original sound directly to your phone.",
        "howto_steps": [
            {"title": "Copy TikTok Link", "description": "In the TikTok app, tap Share on the video and select Copy Link.", "icon": "Link"},
            {"title": "Paste URL", "description": "Paste the TikTok link into the box above and click Download.", "icon": "Clipboard"},
            {"title": "Save No Watermark MP4", "description": "Select 'MP4 Without Watermark' to download the clean HD video.", "icon": "Download"},
        ],
        "features": [
            {"title": "No Watermark Logo", "description": "Pulls the clean raw video directly before TikTok stamps their logo overlay.", "icon": "Sparkles"},
            {"title": "HD 1080p Quality", "description": "Maintains crisp original resolution for crystal clear playback.", "icon": "Zap"},
            {"title": "Sound & MP3 Extractor", "description": "Save trending TikTok background audio and sound effects separately.", "icon": "Music"},
            {"title": "Works on All Phones", "description": "Compatible with iPhone, iPad, Android smartphones, and desktop computers.", "icon": "Shield"},
        ],
        "is_enabled": True,
        "noindex": False,
        "canonical_url": "https://savereel.pro/tiktok-video-downloader",
        "faqs": [
            {"question": "How does SaveReel remove the TikTok watermark?", "answer": "TikTok server backends maintain both the raw uploaded video and a watermarked copy. SaveReel accesses the raw original stream before the logo overlay is added.", "is_global": False},
            {"question": "Can I save TikTok videos to my iPhone camera roll without watermark?", "answer": "Yes. Open SaveReel in Safari, paste your TikTok link, tap Download, then tap the Share icon in Safari and select 'Save Video'.", "is_global": False},
            {"question": "Can I download TikTok sounds and audio tracks?", "answer": "Yes. You can choose to download the video as an MP4 or extract just the sound as an MP3.", "is_global": False},
            {"question": "Can I download private TikTok videos?", "answer": "No. For privacy and security reasons, SaveReel only downloads public videos.", "is_global": False},
            {"question": "Does this work for TikTok photo slideshows?", "answer": "Yes, slideshows can be converted and downloaded as an MP4 video or audio track.", "is_global": False},
            {"question": "Do I need to sign in to my TikTok account?", "answer": "No login credentials or account connections are ever needed.", "is_global": False},
        ]
    },
    {
        "slug": "instagram-reels-downloader",
        "title": "Instagram Reels Downloader - Free HD MP4 | SaveReel.pro",
        "meta_description": "Free Instagram Reels Downloader. Save Reels, clips, and videos in 1080p Full HD MP4 with original audio. No login or app installation required.",
        "h1": "Instagram Reels Downloader - Save 1080p HD Reels",
        "intro": "Save Instagram Reels, clips, and videos in Full HD 1080p MP4 with clear original audio. Completely free and runs in your browser.",
        "howto_steps": [
            {"title": "Copy Reel URL", "description": "Tap the three dots (...) or Share icon on Instagram and tap Copy Link.", "icon": "Link"},
            {"title": "Paste URL Above", "description": "Paste the Instagram link into SaveReel and click Download.", "icon": "Clipboard"},
            {"title": "Save to Device", "description": "Download your 1080p MP4 Reel with audio directly to your camera roll or PC.", "icon": "Download"},
        ],
        "features": [
            {"title": "1080p Full HD Quality", "description": "Fetches the highest resolution stream available from Instagram.", "icon": "Sparkles"},
            {"title": "Original Audio Kept", "description": "Guarantees music and voice tracks are retained in the downloaded MP4.", "icon": "Music"},
            {"title": "Zero Credentials Needed", "description": "We never ask for your Instagram password, token, or account details.", "icon": "Shield"},
            {"title": "Mobile Optimized", "description": "Works smoothly on iOS Safari and Android Chrome without app downloads.", "icon": "Zap"},
        ],
        "is_enabled": True,
        "noindex": False,
        "canonical_url": "https://savereel.pro/instagram-reels-downloader",
        "faqs": [
            {"question": "How do I download Instagram Reels with audio?", "answer": "Copy the Reel link from the Instagram app, paste it into SaveReel, and click Download. The downloaded MP4 contains the full video and audio merged.", "is_global": False},
            {"question": "Can I download Reels from private Instagram accounts?", "answer": "SaveReel only downloads from public profiles. Private posts cannot be accessed anonymously.", "is_global": False},
            {"question": "Why do some downloaders fail on Instagram links?", "answer": "Instagram frequently changes its media delivery URLs and requires modern browser headers. SaveReel uses up-to-date extractor protocols to ensure reliable fetching.", "is_global": False},
            {"question": "Can I save Reels directly to my iPhone Photos app?", "answer": "Yes. Once downloaded in Safari, tap the Downloads icon in the browser toolbar, open the file, tap the Share icon, and select 'Save Video'.", "is_global": False},
            {"question": "Is it free to download Instagram Reels?", "answer": "Yes, SaveReel is 100% free with no limits on how many public Reels you can save.", "is_global": False},
            {"question": "Does SaveReel store copies of the videos I download?", "answer": "No. Downloads are streamed directly and purged from temporary storage within 10 minutes.", "is_global": False},
        ]
    },
    {
        "slug": "pinterest-video-downloader",
        "title": "Pinterest Video Downloader - Free HD MP4 | SaveReel.pro",
        "meta_description": "Download Pinterest videos, Idea Pins, and clips in crisp 1080p HD MP4. Free online Pinterest pin saver for iPhone, Android, and PC.",
        "h1": "Pinterest Video Downloader - Save Pins in HD MP4",
        "intro": "Save DIY tutorials, aesthetic clips, recipes, and Idea Pins from Pinterest in high definition 1080p MP4 directly to your device.",
        "howto_steps": [
            {"title": "Copy Pin Link", "description": "Click the Share button on any Pinterest pin or copy the pin.it URL.", "icon": "Link"},
            {"title": "Paste into SaveReel", "description": "Paste the Pinterest link into the search bar above.", "icon": "Clipboard"},
            {"title": "Save HD Video", "description": "Click Download to save the MP4 video file to your computer or phone.", "icon": "Download"},
        ],
        "features": [
            {"title": "Supports pin.it & Web URLs", "description": "Seamlessly resolves short share links and full desktop Pinterest URLs.", "icon": "Link"},
            {"title": "1080p High Definition", "description": "Extracts the highest bitrate video source available on Pinterest.", "icon": "Sparkles"},
            {"title": "Idea Pins & GIFs", "description": "Download animated video pins, loops, and Idea Pin video segments.", "icon": "Music"},
            {"title": "No Registration", "description": "Download instantly without creating an account or logging in.", "icon": "Shield"},
        ],
        "is_enabled": True,
        "noindex": False,
        "canonical_url": "https://savereel.pro/pinterest-video-downloader",
        "faqs": [
            {"question": "How do I save a Pinterest video to my phone gallery?", "answer": "Copy the pin link, paste it into SaveReel in Safari or Chrome, and click Download. On mobile devices, save the resulting MP4 file to your photo library.", "is_global": False},
            {"question": "Does SaveReel support pin.it short links?", "answer": "Yes, SaveReel automatically resolves short pin.it links to the full canonical pin and extracts the video stream.", "is_global": False},
            {"question": "Can I download pins from private or secret boards?", "answer": "No. SaveReel only downloads public pins. Secret boards require account authentication which is not accessible publicly.", "is_global": False},
            {"question": "Can I download Idea Pins with audio?", "answer": "Yes, video Idea Pins that include sound are downloaded with the complete audio track preserved.", "is_global": False},
            {"question": "Is it free to download Pinterest videos?", "answer": "Yes, SaveReel is completely free with no limits.", "is_global": False},
            {"question": "What video format will the downloaded pin be?", "answer": "Videos are saved in universally compatible MP4 format.", "is_global": False},
        ]
    },
    {
        "slug": "facebook-video-downloader",
        "title": "Facebook Video Downloader - Free HD MP4 | SaveReel.pro",
        "meta_description": "Download Facebook videos, Watch clips, and Reels in Full HD 1080p MP4. Free online FB video saver. Fast, secure, and works on all devices.",
        "h1": "Facebook Video Downloader - Save Public Videos in HD",
        "intro": "Download public Facebook videos, Facebook Watch streams, and Facebook Reels in 1080p Full HD MP4 or audio format without hassle.",
        "howto_steps": [
            {"title": "Copy Facebook Link", "description": "Click the Share button on the Facebook post and select Copy Link.", "icon": "Link"},
            {"title": "Paste URL", "description": "Paste the facebook.com or fb.watch link into the search field.", "icon": "Clipboard"},
            {"title": "Download HD Video", "description": "Select HD 1080p or SD quality and save the video file directly.", "icon": "Download"},
        ],
        "features": [
            {"title": "HD 1080p & 720p Options", "description": "Download in crystal-clear High Definition whenever available.", "icon": "Sparkles"},
            {"title": "Facebook Watch & Reels", "description": "Full support for FB Watch clips, live replay videos, and Reels.", "icon": "Zap"},
            {"title": "Clean MP4 Output", "description": "Universal MP4 format compatible with all media players and editors.", "icon": "Music"},
            {"title": "Safe & Free", "description": "No intrusive software, adware, or personal credentials required.", "icon": "Shield"},
        ],
        "is_enabled": True,
        "noindex": False,
        "canonical_url": "https://savereel.pro/facebook-video-downloader",
        "faqs": [
            {"question": "Can I download Facebook videos in full 1080p HD?", "answer": "Yes, if the original creator uploaded the video in HD, SaveReel will offer 1080p or 720p HD MP4 download options.", "is_global": False},
            {"question": "Can I download private Facebook videos or closed group posts?", "answer": "No. Online downloaders can only access public posts, public pages, and public group videos.", "is_global": False},
            {"question": "How do I get the video URL from Facebook mobile app?", "answer": "Tap the Share button below the video, then tap 'Copy Link'. You can also tap the three dots (...) and tap 'Copy link'.", "is_global": False},
            {"question": "Does SaveReel support fb.watch short links?", "answer": "Yes, fb.watch links are fully supported and automatically resolved.", "is_global": False},
            {"question": "Can I convert Facebook videos to MP3 audio?", "answer": "Yes, select the MP3 audio download option to extract the audio track.", "is_global": False},
            {"question": "Is there a limit on file size?", "answer": "SaveReel supports downloads up to 500MB and video durations up to 60 minutes.", "is_global": False},
        ]
    },
    {
        "slug": "twitter-video-downloader",
        "title": "Twitter Video Downloader - Free X MP4 | SaveReel.pro",
        "meta_description": "Download Twitter (X) videos and GIFs in HD 1080p MP4. Free online video downloader for tweets. Fast, easy, and works across mobile and desktop.",
        "h1": "Twitter (X) Video Downloader - Save HD MP4 & GIFs",
        "intro": "Download videos, breaking news clips, and animated GIFs from X (formerly Twitter) in high-definition MP4 with zero quality loss.",
        "howto_steps": [
            {"title": "Copy Tweet URL", "description": "Click the Share button on the tweet and select Copy Link to Tweet.", "icon": "Link"},
            {"title": "Paste URL", "description": "Paste the twitter.com or x.com link into SaveReel and click Download.", "icon": "Clipboard"},
            {"title": "Select Quality", "description": "Pick your desired video resolution (1080p, 720p, 480p) and save the MP4.", "icon": "Download"},
        ],
        "features": [
            {"title": "Twitter & X.com Support", "description": "Supports both traditional twitter.com links and modern x.com post URLs.", "icon": "Link"},
            {"title": "GIFs Saved as MP4", "description": "Twitter GIFs are animated MP4 files which you can save in high quality.", "icon": "Sparkles"},
            {"title": "Bitrate Quality Ladder", "description": "Choose between multiple bitrate options to balance quality and file size.", "icon": "Zap"},
            {"title": "No Account Required", "description": "Save public tweets without logging in or connecting your Twitter account.", "icon": "Shield"},
        ],
        "is_enabled": True,
        "noindex": False,
        "canonical_url": "https://savereel.pro/twitter-video-downloader",
        "faqs": [
            {"question": "How do I download videos and GIFs from X (Twitter)?", "answer": "Copy the tweet's link using the Share button, paste it into SaveReel, and select your preferred quality. The file will download immediately as an MP4.", "is_global": False},
            {"question": "Why are Twitter GIFs downloaded as MP4 files?", "answer": "X (Twitter) automatically converts all uploaded GIFs into lightweight, looping MP4 video files to optimize playback speed. SaveReel downloads this crisp source MP4.", "is_global": False},
            {"question": "Does SaveReel support x.com and mobile.twitter.com links?", "answer": "Yes. SaveReel seamlessly handles x.com, twitter.com, mobile.twitter.com, and sharing redirect URLs.", "is_global": False},
            {"question": "Can I download Twitter videos on iPhone and Android?", "answer": "Yes. SaveReel runs directly inside mobile web browsers without needing third-party apps.", "is_global": False},
            {"question": "Can I download videos from private Twitter accounts?", "answer": "No. Videos from protected or private accounts cannot be extracted anonymously.", "is_global": False},
            {"question": "Is it free to use this Twitter video downloader?", "answer": "Yes, SaveReel is 100% free with unlimited downloads.", "is_global": False},
        ]
    }
]


AD_SLOTS_SEED_DATA = [
    {
        "id": "header",
        "name": "Header Leaderboard Banner",
        "is_enabled": False,
        "code_snippet": "<!-- Header Ad Placeholder (728x90) -->\n<div class=\"w-full h-full flex items-center justify-center bg-zinc-100 dark:bg-zinc-800 text-zinc-400 text-xs font-mono border border-dashed border-zinc-300 dark:border-zinc-700 rounded-xl\">Advertisement (Header 728x90)</div>",
        "device_targeting": "all",
        "page_targeting": "all",
        "min_height_px": 90
    },
    {
        "id": "below_input",
        "name": "Below URL Input Banner",
        "is_enabled": False,
        "code_snippet": "<!-- Below Input Ad Placeholder (728x90) -->\n<div class=\"w-full h-full flex items-center justify-center bg-zinc-100 dark:bg-zinc-800 text-zinc-400 text-xs font-mono border border-dashed border-zinc-300 dark:border-zinc-700 rounded-xl\">Advertisement (Below Input 728x90)</div>",
        "device_targeting": "all",
        "page_targeting": "all",
        "min_height_px": 90
    },
    {
        "id": "above_formats",
        "name": "Above Format Selection Card",
        "is_enabled": False,
        "code_snippet": "<!-- Above Formats Ad Placeholder (300x250) -->\n<div class=\"w-full h-full flex items-center justify-center bg-zinc-100 dark:bg-zinc-800 text-zinc-400 text-xs font-mono border border-dashed border-zinc-300 dark:border-zinc-700 rounded-xl\">Advertisement (Rectangle 300x250)</div>",
        "device_targeting": "all",
        "page_targeting": "all",
        "min_height_px": 250
    },
    {
        "id": "footer",
        "name": "Footer Leaderboard Banner",
        "is_enabled": False,
        "code_snippet": "<!-- Footer Ad Placeholder (728x90) -->\n<div class=\"w-full h-full flex items-center justify-center bg-zinc-100 dark:bg-zinc-800 text-zinc-400 text-xs font-mono border border-dashed border-zinc-300 dark:border-zinc-700 rounded-xl\">Advertisement (Footer 728x90)</div>",
        "device_targeting": "all",
        "page_targeting": "all",
        "min_height_px": 90
    },
    {
        "id": "sidebar",
        "name": "Sidebar Sticky Skyscraper",
        "is_enabled": False,
        "code_snippet": "<!-- Sidebar Ad Placeholder (160x600) -->\n<div class=\"w-full h-full flex items-center justify-center bg-zinc-100 dark:bg-zinc-800 text-zinc-400 text-xs font-mono border border-dashed border-zinc-300 dark:border-zinc-700 rounded-xl\">Advertisement (Sidebar 160x600)</div>",
        "device_targeting": "desktop",
        "page_targeting": "all",
        "min_height_px": 600
    }
]


OVERLAYS_SEED_DATA = [
    {
        "id": "promo_modal",
        "name": "Feature Announcement Modal",
        "overlay_type": "modal",
        "is_enabled": False,
        "content_html": "<div class=\"p-6 text-center space-y-4\"><h3 class=\"text-xl font-bold text-zinc-900 dark:text-white\">🎉 Save Audio as 192kbps MP3</h3><p class=\"text-sm text-zinc-600 dark:text-zinc-400\">You can now extract crystal-clear high bitrate MP3 audio from any YouTube video, TikTok, or Reel with one click!</p></div>",
        "trigger_type": "delay",
        "delay_sec": 5,
        "frequency_cap_hours": 24,
        "device_targeting": "all",
        "page_targeting": "all",
        "close_delay_sec": 0
    },
    {
        "id": "sticky_bar",
        "name": "Bottom Tip Sticky Bar",
        "overlay_type": "sticky_bar",
        "is_enabled": False,
        "content_html": "<div class=\"px-4 py-3 flex items-center justify-between text-xs sm:text-sm font-medium text-white\"><span>💡 Tip: Add SaveReel to your home screen for quick 1-tap video saving!</span></div>",
        "trigger_type": "delay",
        "delay_sec": 3,
        "frequency_cap_hours": 48,
        "device_targeting": "mobile",
        "page_targeting": "all",
        "close_delay_sec": 0
    },
    {
        "id": "exit_intent",
        "name": "Exit Intent Bookmark Reminder",
        "overlay_type": "exit_intent",
        "is_enabled": False,
        "content_html": "<div class=\"p-6 text-center space-y-3\"><h3 class=\"text-lg font-bold text-zinc-900 dark:text-white\">Don't lose your downloader!</h3><p class=\"text-sm text-zinc-600 dark:text-zinc-400\">Press Ctrl+D (Cmd+D on Mac) to bookmark SaveReel for your next video download.</p></div>",
        "trigger_type": "exit_intent",
        "delay_sec": 0,
        "frequency_cap_hours": 72,
        "device_targeting": "desktop",
        "page_targeting": "all",
        "close_delay_sec": 0
    }
]


async def init_database():
    """Create all tables and seed research data into SQLite."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as session:
        # 1. Admin User
        admin_check = await session.execute(select(AdminUser).where(AdminUser.username == DEFAULT_ADMIN_USER))
        if not admin_check.scalar_one_or_none():
            hashed = hash_password(DEFAULT_ADMIN_PASS)
            admin = AdminUser(
                username=DEFAULT_ADMIN_USER,
                password_hash=hashed,
                is_active=True,
                created_at=datetime.utcnow()
            )
            session.add(admin)
            print(f"[Init DB] Seeded default admin user: '{DEFAULT_ADMIN_USER}' (password configured)")

        # 2. SEO Settings
        seo_check = await session.execute(select(SEOSettings).where(SEOSettings.id == 1))
        if not seo_check.scalar_one_or_none():
            seo = SEOSettings(id=1)
            session.add(seo)
            print("[Init DB] Seeded default SEO settings")

        # 3. Tracking Settings
        track_check = await session.execute(select(TrackingSettings).where(TrackingSettings.id == 1))
        if not track_check.scalar_one_or_none():
            track = TrackingSettings(id=1)
            session.add(track)
            print("[Init DB] Seeded default tracking settings")

        # 4. Ad Slots
        for slot_data in AD_SLOTS_SEED_DATA:
            slot_check = await session.execute(select(AdSlot).where(AdSlot.id == slot_data["id"]))
            if not slot_check.scalar_one_or_none():
                slot = AdSlot(**slot_data)
                session.add(slot)
        print(f"[Init DB] Seeded {len(AD_SLOTS_SEED_DATA)} standard AdSlots")

        # 5. Overlays
        for overlay_data in OVERLAYS_SEED_DATA:
            overlay_check = await session.execute(select(OverlaySettings).where(OverlaySettings.id == overlay_data["id"]))
            if not overlay_check.scalar_one_or_none():
                overlay = OverlaySettings(**overlay_data)
                session.add(overlay)
        print(f"[Init DB] Seeded {len(OVERLAYS_SEED_DATA)} standard OverlaySettings")

        # 6. SEO Pages & FAQs
        pages_count = 0
        faqs_count = 0
        for p_data in PAGES_SEED_DATA:
            faqs = p_data.pop("faqs", [])
            page_check = await session.execute(select(Page).where(Page.slug == p_data["slug"]))
            existing_page = page_check.scalar_one_or_none()
            if not existing_page:
                page = Page(**p_data)
                session.add(page)
                pages_count += 1
                for idx, faq_item in enumerate(faqs):
                    faq = FAQ(
                        page_slug=p_data["slug"],
                        question=faq_item["question"],
                        answer=faq_item["answer"],
                        sort_order=idx,
                        is_global=faq_item.get("is_global", False),
                        is_enabled=True
                    )
                    session.add(faq)
                    faqs_count += 1

        print(f"[Init DB] Seeded {pages_count} SEO Landing Pages and {faqs_count} FAQs")

        # 7. Initial Audit Log
        audit_check = await session.execute(select(AuditLog))
        if not audit_check.scalars().first():
            log = AuditLog(
                ip="127.0.0.1",
                user="system",
                action="database_initialized",
                details="SaveReel SQLite database initialized with research content, admin account, and seed settings."
            )
            session.add(log)

        await session.commit()
    print("[Init DB] Database initialization completed successfully.")


if __name__ == "__main__":
    asyncio.run(init_database())
