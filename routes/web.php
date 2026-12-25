<?php

use App\Http\Controllers\AccountTeamController;
use App\Http\Controllers\AiStudioController;
use App\Http\Controllers\AnalyticsController;
use App\Http\Controllers\BillingController;
use App\Http\Controllers\BillingWebhookController;
use App\Http\Controllers\BlogController;
use App\Http\Controllers\BrandKitController;
use App\Http\Controllers\BrochureController;
use App\Http\Controllers\BusinessCardController;
use App\Http\Controllers\BusinessProfileController;
use App\Http\Controllers\ChannelsController;
use App\Http\Controllers\CrmController;
use App\Http\Controllers\EditorMediaController;
use App\Http\Controllers\FunnelController;
use App\Http\Controllers\IntegrationsController;
use App\Http\Controllers\MarketingController;
use App\Http\Controllers\MarketingSeoController;
use App\Http\Controllers\MediaLibraryController;
use App\Http\Controllers\MetaWhatsAppWebhookController;
use App\Http\Controllers\PlatformAdminController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\PublicBrochureController;
use App\Http\Controllers\PublicBusinessCardController;
use App\Http\Controllers\PublicChatController;
use App\Http\Controllers\PublicQuotationController;
use App\Http\Controllers\QuotationController;
use App\Http\Controllers\SeoController;
use App\Http\Controllers\SeoV2Controller;
use App\Http\Controllers\SettingsController;
use App\Http\Controllers\SocialController;
use App\Http\Controllers\TodayController;
use App\Http\Controllers\WebsiteRankCheckerController;
use App\Http\Controllers\WhatsAppController;
use App\Http\Controllers\WorkspacePageController;
use App\Http\Controllers\ZavuWebhookController;
use App\Http\Middleware\EnsureSuperAdmin;
use App\Http\Middleware\PublicChatCors;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    $marketing = config('seo.marketing');
    $publicBase = rtrim((string) ($marketing['public_url'] ?? config('app.url')), '/');

    return Inertia::render('Welcome', [
        'canLogin' => Route::has('login'),
        'canRegister' => Route::has('register'),
        'seo' => [
            'title' => $marketing['title'],
            'description' => $marketing['description'],
            'keywords' => $marketing['keywords'],
            'canonical' => $publicBase.'/',
            'image' => filled($marketing['og_image'] ?? null)
                ? (str_starts_with($marketing['og_image'], 'http')
                    ? $marketing['og_image']
                    : $publicBase.$marketing['og_image'])
                : null,
        ],
    ]);
})->name('welcome');

Route::get('/about', [MarketingController::class, 'about'])->name('about');
Route::get('/privacy', [MarketingController::class, 'privacy'])->name('privacy');
Route::get('/terms', [MarketingController::class, 'terms'])->name('terms');
Route::get('/data-deletion', [MarketingController::class, 'dataDeletion'])->name('data-deletion');
Route::get('/pricing', [MarketingController::class, 'pricing'])->name('pricing');
Route::get('/contact', [MarketingController::class, 'contact'])->name('contact');
Route::post('/contact', [MarketingController::class, 'contactStore'])
    ->middleware('throttle:10,1')
    ->name('contact.store');
Route::get('/website-rank-checker', [WebsiteRankCheckerController::class, 'show'])
    ->name('website-rank-checker');
Route::post('/website-rank-checker', [WebsiteRankCheckerController::class, 'check'])
    ->middleware('throttle:20,1')
    ->name('website-rank-checker.check');
Route::get('/website-rank-checker/r/{domain}', [WebsiteRankCheckerController::class, 'status'])
    ->name('website-rank-checker.status');

Route::get('/robots.txt', [MarketingSeoController::class, 'robots'])->name('robots');
Route::get('/sitemap.xml', [MarketingSeoController::class, 'sitemap'])->name('sitemap');

Route::get('/f/{slug}', [FunnelController::class, 'showPublic'])->name('funnels.public');
Route::post('/f/{slug}/lead', [FunnelController::class, 'captureLead'])
    ->middleware('throttle:30,1')
    ->name('funnels.lead');

Route::get('/c/{token}', [PublicBusinessCardController::class, 'show'])
    ->name('studio.cards.public');
Route::get('/c/{token}/qr', [PublicBusinessCardController::class, 'qr'])
    ->middleware('throttle:60,1')
    ->name('studio.cards.public.qr');
Route::post('/c/{token}/track', [PublicBusinessCardController::class, 'track'])
    ->middleware('throttle:60,1')
    ->name('studio.cards.public.track');

Route::get('/chat.js', function () {
    $path = public_path('chat.js');
    abort_unless(is_file($path), 404);

    return response()->file($path, [
        'Content-Type' => 'application/javascript; charset=UTF-8',
        'Cache-Control' => 'public, max-age=300',
    ]);
})->name('chat.script');

Route::middleware(['throttle:60,1', PublicChatCors::class])->group(function () {
    Route::get('/chat/{key}', [PublicChatController::class, 'show'])
        ->where('key', '[A-Za-z0-9]{20,64}')
        ->name('chat.show');
    Route::get('/chat/{key}/messages', [PublicChatController::class, 'messages'])
        ->where('key', '[A-Za-z0-9]{20,64}')
        ->name('chat.messages');
    Route::post('/chat/{key}/messages', [PublicChatController::class, 'store'])
        ->where('key', '[A-Za-z0-9]{20,64}')
        ->name('chat.messages.store');
    Route::post('/chat/{key}/lead', [PublicChatController::class, 'lead'])
        ->where('key', '[A-Za-z0-9]{20,64}')
        ->name('chat.lead.store');
    Route::options('/chat/{key}', fn () => response('', 204))
        ->where('key', '[A-Za-z0-9]{20,64}');
    Route::options('/chat/{key}/messages', fn () => response('', 204))
        ->where('key', '[A-Za-z0-9]{20,64}');
    Route::options('/chat/{key}/lead', fn () => response('', 204))
        ->where('key', '[A-Za-z0-9]{20,64}');
});

Route::get('/b/{token}', [PublicBrochureController::class, 'show'])
    ->name('studio.brochures.public');
Route::post('/b/{token}/track', [PublicBrochureController::class, 'track'])
    ->middleware('throttle:60,1')
    ->name('studio.brochures.public.track');
Route::get('/b/{token}/qr', [PublicBrochureController::class, 'qr'])
    ->middleware('throttle:60,1')
    ->name('studio.brochures.public.qr');
Route::get('/b/{token}/pdf', [PublicBrochureController::class, 'pdf'])
    ->middleware('throttle:30,1')
    ->name('studio.brochures.public.pdf');

Route::get('/q/{token}', [PublicQuotationController::class, 'show'])
    ->name('studio.quotations.public');
Route::post('/q/{token}/track', [PublicQuotationController::class, 'track'])
    ->middleware('throttle:60,1')
    ->name('studio.quotations.public.track');
Route::get('/q/{token}/pdf', [PublicQuotationController::class, 'pdf'])
    ->middleware('throttle:30,1')
    ->name('studio.quotations.public.pdf');

Route::post('/webhooks/stripe', [BillingWebhookController::class, 'stripe'])
    ->middleware('throttle:120,1')
    ->name('webhooks.stripe');
Route::post('/webhooks/razorpay', [BillingWebhookController::class, 'razorpay'])
    ->middleware('throttle:120,1')
    ->name('webhooks.razorpay');
Route::post('/webhooks/zavu/{workspace}', ZavuWebhookController::class)
    ->middleware('throttle:180,1')
    ->name('webhooks.zavu');
Route::get('/webhooks/meta/whatsapp', [MetaWhatsAppWebhookController::class, 'verifyApp'])
    ->middleware('throttle:60,1')
    ->name('webhooks.meta.whatsapp.app.verify');
Route::post('/webhooks/meta/whatsapp', [MetaWhatsAppWebhookController::class, 'receiveApp'])
    ->middleware('throttle:600,1')
    ->name('webhooks.meta.whatsapp.app');
Route::get('/webhooks/meta/whatsapp/{workspace}', [MetaWhatsAppWebhookController::class, 'verify'])
    ->middleware('throttle:60,1')
    ->name('webhooks.meta.whatsapp.verify');
Route::post('/webhooks/meta/whatsapp/{workspace}', [MetaWhatsAppWebhookController::class, 'receive'])
    ->middleware('throttle:180,1')
    ->name('webhooks.meta.whatsapp');

Route::middleware(['auth', 'verified', 'workspace.setup', 'module'])->group(function () {
    Route::get('/home', [PlatformAdminController::class, 'home'])->name('home');
    Route::post('/admin/leave-simulation', [PlatformAdminController::class, 'leaveSimulation'])
        ->name('admin.leave-simulation');

    Route::middleware(EnsureSuperAdmin::class)->prefix('admin')->name('admin.')->group(function () {
        Route::get('/', [PlatformAdminController::class, 'dashboard'])->name('dashboard');
        Route::get('/users', [PlatformAdminController::class, 'users'])->name('users');
        Route::post('/users', [PlatformAdminController::class, 'storeUser'])->name('users.store');
        Route::patch('/users/{user}', [PlatformAdminController::class, 'updateUser'])->name('users.update');
        Route::post('/users/{user}/simulate', [PlatformAdminController::class, 'simulateUser'])->name('users.simulate');
        Route::get('/workspaces', [PlatformAdminController::class, 'workspaces'])->name('workspaces');
        Route::patch('/workspaces/{workspace}', [PlatformAdminController::class, 'updateWorkspace'])->name('workspaces.update');
        Route::post('/workspaces/{workspace}/enter', [PlatformAdminController::class, 'enterWorkspace'])->name('workspaces.enter');
        Route::post('/leave-workspace', [PlatformAdminController::class, 'leaveWorkspace'])->name('leave-workspace');
        Route::get('/billing', [PlatformAdminController::class, 'billing'])->name('billing');
        Route::get('/activity', [PlatformAdminController::class, 'activity'])->name('activity');
        Route::get('/system', [PlatformAdminController::class, 'system'])->name('system');
        Route::patch('/system', [PlatformAdminController::class, 'updateSystem'])->name('system.update');
        Route::get('/jobs', [PlatformAdminController::class, 'jobs'])->name('jobs');
        Route::post('/jobs/failed/{uuid}/retry', [PlatformAdminController::class, 'retryFailedJob'])->name('jobs.retry');
        Route::post('/jobs/failed/flush', [PlatformAdminController::class, 'flushFailedJobs'])->name('jobs.flush');
        Route::get('/ai-logs', [PlatformAdminController::class, 'aiLogs'])->name('ai-logs');
        Route::get('/ai-logs/{history}', [PlatformAdminController::class, 'aiLogShow'])->name('ai-logs.show');
        Route::post('/ai-logs/clear-failover', [PlatformAdminController::class, 'clearAiFailover'])->name('ai-logs.clear-failover');
        Route::patch('/menus/{key}', [PlatformAdminController::class, 'updateMenu'])->name('menus.update');
        Route::patch('/social-platforms/{key}', [PlatformAdminController::class, 'updateSocialPlatform'])->name('social-platforms.update');
    });

    // Client Marketing OS
    Route::redirect('/today', '/dashboard', 301);
    Route::get('/dashboard', TodayController::class)->name('dashboard');
    Route::get('/business', [BusinessProfileController::class, 'edit'])->name('business.edit');
    Route::post('/business/logo', [BusinessProfileController::class, 'storeLogo'])->name('business.logo.store');
    Route::get('/brand', [BrandKitController::class, 'edit'])->name('brand.edit');
    Route::post('/brand', [BrandKitController::class, 'store'])->name('brand.store');
    Route::post('/brand/{brand}', [BrandKitController::class, 'update'])->name('brand.update');
    Route::post('/brand/{brand}/activate', [BrandKitController::class, 'activate'])->name('brand.activate');
    Route::delete('/brand/{brand}', [BrandKitController::class, 'destroy'])->name('brand.destroy');
    Route::delete('/brand/{brand}/logo', [BrandKitController::class, 'destroyLogo'])->name('brand.logo.destroy');
    Route::delete('/brand/{brand}/secondary-logo', [BrandKitController::class, 'destroySecondaryLogo'])->name('brand.secondary_logo.destroy');
    Route::delete('/brand/{brand}/favicon', [BrandKitController::class, 'destroyFavicon'])->name('brand.favicon.destroy');

    Route::get('/studio/cards', [BusinessCardController::class, 'index'])->name('studio.cards.index');
    Route::post('/studio/cards', [BusinessCardController::class, 'store'])->name('studio.cards.store');
    Route::get('/studio/cards/{card}/edit', [BusinessCardController::class, 'edit'])->name('studio.cards.edit');
    Route::post('/studio/cards/{card}', [BusinessCardController::class, 'update'])->name('studio.cards.update');
    Route::post('/studio/cards/{card}/duplicate', [BusinessCardController::class, 'duplicate'])->name('studio.cards.duplicate');
    Route::get('/studio/cards/{card}/pdf', [BusinessCardController::class, 'pdf'])->name('studio.cards.pdf');
    Route::delete('/studio/cards/{card}', [BusinessCardController::class, 'destroy'])->name('studio.cards.destroy');

    Route::get('/studio/brochures', [BrochureController::class, 'index'])->name('studio.brochures.index');
    Route::post('/studio/brochures', [BrochureController::class, 'store'])->name('studio.brochures.store');
    Route::get('/studio/brochures/{brochure}/edit', [BrochureController::class, 'edit'])->name('studio.brochures.edit');
    Route::post('/studio/brochures/{brochure}', [BrochureController::class, 'update'])->name('studio.brochures.update');
    Route::post('/studio/brochures/{brochure}/sync', [BrochureController::class, 'syncFromWorkspace'])->name('studio.brochures.sync');
    Route::post('/studio/brochures/{brochure}/duplicate', [BrochureController::class, 'duplicate'])->name('studio.brochures.duplicate');
    Route::get('/studio/brochures/{brochure}/pdf', [BrochureController::class, 'pdf'])->name('studio.brochures.pdf');
    Route::delete('/studio/brochures/{brochure}', [BrochureController::class, 'destroy'])->name('studio.brochures.destroy');

    Route::get('/studio/quotations', [QuotationController::class, 'index'])->name('studio.quotations.index');
    Route::post('/studio/quotations', [QuotationController::class, 'store'])->name('studio.quotations.store');
    Route::get('/studio/quotations/{quotation}/edit', [QuotationController::class, 'edit'])->name('studio.quotations.edit');
    Route::post('/studio/quotations/{quotation}', [QuotationController::class, 'update'])->name('studio.quotations.update');
    Route::post('/studio/quotations/{quotation}/duplicate', [QuotationController::class, 'duplicate'])->name('studio.quotations.duplicate');
    Route::get('/studio/quotations/{quotation}/pdf', [QuotationController::class, 'pdf'])->name('studio.quotations.pdf');
    Route::delete('/studio/quotations/{quotation}', [QuotationController::class, 'destroy'])->name('studio.quotations.destroy');

    Route::get('/media', [MediaLibraryController::class, 'index'])->name('media.index');
    Route::get('/media/picker', [MediaLibraryController::class, 'picker'])->name('media.picker');
    Route::post('/media', [MediaLibraryController::class, 'store'])->name('media.store');
    Route::patch('/media/{media}', [MediaLibraryController::class, 'update'])->name('media.update');
    Route::delete('/media/{media}', [MediaLibraryController::class, 'destroy'])->name('media.destroy');

    Route::post('/social/analytics/sync', [SocialController::class, 'syncAnalytics'])->name('social.analytics.sync');
    Route::post('/social/posts/{post}/analytics/sync', [SocialController::class, 'syncPostAnalytics'])->name('social.posts.analytics.sync');
    Route::get('/social', [SocialController::class, 'index'])->name('social.index');
    Route::post('/social/posts', [SocialController::class, 'store'])->name('social.posts.store');
    Route::patch('/social/posts/{post}', [SocialController::class, 'update'])->name('social.posts.update');
    Route::post('/social/posts/{post}/approve', [SocialController::class, 'approve'])->name('social.posts.approve');
    Route::post('/social/posts/{post}/publish', [SocialController::class, 'publishNow'])->name('social.posts.publish');
    Route::post('/social/posts/{post}/retry', [SocialController::class, 'retry'])->name('social.posts.retry');
    Route::post('/social/posts/{post}/posters', [SocialController::class, 'generatePosters'])->name('social.posts.posters');
    Route::delete('/social/posts/{post}', [SocialController::class, 'destroyPost'])->name('social.posts.destroy');
    Route::post('/social/accounts', [SocialController::class, 'connectStub'])->name('social.accounts.store');
    Route::get('/social/oauth/{platform}/start', [SocialController::class, 'oauthStart'])
        ->whereIn('platform', ['facebook', 'instagram', 'threads', 'linkedin', 'x'])
        ->name('social.oauth.start');
    Route::get('/social/oauth/{platform}/callback', [SocialController::class, 'oauthCallback'])->name('social.oauth.callback');
    Route::post('/social/oauth/select-page', [SocialController::class, 'selectOAuthPage'])->name('social.oauth.select-page');
    Route::post('/social/oauth/cancel-page-pick', [SocialController::class, 'cancelOAuthPagePick'])->name('social.oauth.cancel-page-pick');
    Route::post('/social/accounts/health-check', [SocialController::class, 'healthCheck'])->name('social.accounts.health-check');
    Route::post('/social/accounts/test-all', [SocialController::class, 'testAllConnections'])->name('social.accounts.test-all');
    Route::post('/social/accounts/{account}/test', [SocialController::class, 'testConnection'])->name('social.accounts.test');
    Route::post('/social/accounts/{account}/reconnect', [SocialController::class, 'reconnect'])->name('social.accounts.reconnect');
    Route::post('/social/accounts/{account}/disconnect', [SocialController::class, 'disconnect'])->name('social.accounts.disconnect');
    Route::delete('/social/accounts/{account}', [SocialController::class, 'destroyAccount'])->name('social.accounts.destroy');

    Route::get('/seo', [SeoController::class, 'index'])->name('seo.index');
    Route::post('/seo/sites', [SeoController::class, 'storeSite'])->name('seo.sites.store');
    Route::post('/seo/sites/{site}/crawl', [SeoController::class, 'crawlNow'])->name('seo.sites.crawl');
    Route::get('/seo/sites/{site}/gsc', [SeoController::class, 'connectGsc'])
        ->middleware('plan:seo_apis')
        ->name('seo.sites.gsc');
    Route::post('/seo/sites/{site}/gsc/sync', [SeoController::class, 'syncGsc'])
        ->middleware(['plan:seo_apis', 'throttle:3,60'])
        ->name('seo.sites.gsc.sync');
    Route::delete('/seo/sites/{site}/gsc', [SeoController::class, 'disconnectGsc'])
        ->name('seo.sites.gsc.disconnect');
    Route::get('/seo/gsc/callback', [SeoController::class, 'gscCallback'])->name('seo.gsc.callback');
    Route::get('/seo/sites/{site}/gbp', [SeoController::class, 'connectGbp'])
        ->middleware('plan:seo_apis')
        ->name('seo.sites.gbp');
    Route::get('/seo/gbp/callback', [SeoController::class, 'gbpCallback'])->name('seo.gbp.callback');
    Route::post('/seo/sites/{site}/gbp/location', [SeoController::class, 'selectGbpLocation'])
        ->middleware('plan:seo_apis')
        ->name('seo.sites.gbp.location');
    Route::post('/seo/sites/{site}/gbp/refresh', [SeoController::class, 'refreshGbp'])
        ->middleware('plan:seo_apis')
        ->name('seo.sites.gbp.refresh');
    Route::patch('/seo/sites/{site}/gbp', [SeoController::class, 'updateGbp'])
        ->middleware('plan:seo_apis')
        ->name('seo.sites.gbp.update');
    Route::post('/seo/sites/{site}/gbp/reviews/reply', [SeoController::class, 'replyGbpReview'])
        ->middleware('plan:seo_apis')
        ->name('seo.sites.gbp.reviews.reply');
    Route::post('/seo/sites/{site}/gbp/posts', [SeoController::class, 'publishGbpPost'])
        ->middleware('plan:seo_apis')
        ->name('seo.sites.gbp.posts');
    Route::delete('/seo/sites/{site}/gbp', [SeoController::class, 'disconnectGbp'])
        ->name('seo.sites.gbp.disconnect');
    Route::post('/seo/sites/{site}/pagespeed', [SeoController::class, 'runPageSpeed'])
        ->middleware(['plan:seo_apis', 'throttle:240,1'])
        ->name('seo.sites.pagespeed');
    Route::post('/seo/sites/{site}/rankway', [SeoController::class, 'refreshRankway'])
        ->middleware('throttle:20,1')
        ->name('seo.sites.rankway');
    Route::patch('/seo/sites/{site}/crawl-settings', [SeoController::class, 'updateCrawlSettings'])->name('seo.sites.crawl-settings');
    Route::post('/seo/keywords', [SeoController::class, 'storeKeyword'])->name('seo.keywords.store');
    Route::post('/seo/keywords/research', [SeoController::class, 'researchKeywords'])
        ->middleware('throttle:20,1')
        ->name('seo.keywords.research');
    Route::post('/seo/keywords/track', [SeoController::class, 'trackRanks'])
        ->middleware('plan:seo_metrics')
        ->name('seo.keywords.track');
    Route::post('/seo/keywords/metrics', [SeoController::class, 'refreshMetrics'])
        ->middleware('plan:seo_metrics')
        ->name('seo.keywords.metrics');
    Route::post('/seo/competitors', [SeoController::class, 'storeCompetitor'])->name('seo.competitors.store');
    Route::post('/seo/tasks/generate', [SeoController::class, 'generateTasks'])->name('seo.tasks.generate');
    Route::post('/seo/tasks/{task}/complete', [SeoController::class, 'completeTask'])->name('seo.tasks.complete');
    Route::post('/seo/issues/{issue}/resolve', [SeoController::class, 'resolveIssue'])->name('seo.issues.resolve');
    Route::post('/seo/reports/weekly', [SeoController::class, 'weeklyReport'])->name('seo.reports.weekly');
    Route::get('/seo/reports/{report}/download/{format}', [SeoController::class, 'downloadReport'])
        ->whereIn('format', ['pdf', 'excel', 'xls', 'xlsx'])
        ->name('seo.reports.download');
    Route::get('/seo/export/{type}', [SeoController::class, 'exportTab'])
        ->whereIn('type', ['issues', 'fix', 'keywords', 'tasks', 'todos'])
        ->name('seo.export');
    Route::post('/seo/suggestions/{suggestion}/dismiss', [SeoController::class, 'dismissSuggestion'])->name('seo.suggestions.dismiss');

    Route::post('/seo/sites/{site}/backlinks', [SeoV2Controller::class, 'syncBacklinks'])
        ->middleware('plan:seo_backlinks')
        ->name('seo.sites.backlinks');
    Route::post('/seo/sites/{site}/crawl-mode', [SeoV2Controller::class, 'setCrawlMode'])->name('seo.sites.crawl-mode');
    Route::post('/seo/local-targets', [SeoV2Controller::class, 'storeLocalTarget'])
        ->middleware('plan:seo_local')
        ->name('seo.local.store');
    Route::post('/seo/local-targets/{target}/track', [SeoV2Controller::class, 'trackLocal'])
        ->middleware('plan:seo_local')
        ->name('seo.local.track');
    Route::post('/editor/images', [EditorMediaController::class, 'store'])
        ->middleware('throttle:60,1')
        ->name('editor.images.store');

    Route::get('/blog', [BlogController::class, 'index'])->name('blog.index');
    Route::post('/blog/askefy/connect', [BlogController::class, 'storeAskefyConnection'])
        ->middleware('plan:seo_cms')
        ->name('blog.askefy.connect');
    Route::post('/blog/askefy/disconnect', [BlogController::class, 'disconnectAskefy'])
        ->middleware('plan:seo_cms')
        ->name('blog.askefy.disconnect');
    Route::post('/blog/posts/{post}/askefy', [BlogController::class, 'publishBlogToAskefy'])
        ->middleware('plan:seo_cms')
        ->name('blog.posts.askefy');
    Route::post('/blog/cms/connections', [BlogController::class, 'storeCmsConnection'])
        ->middleware('plan:seo_cms')
        ->name('blog.cms.store');
    Route::post('/blog/content-drafts', [BlogController::class, 'createContentDraft'])
        ->middleware('plan:seo_cms')
        ->name('blog.content.store');
    Route::patch('/blog/content-drafts/{draft}', [BlogController::class, 'updateContentDraft'])
        ->middleware('plan:seo_cms')
        ->name('blog.content.update');
    Route::post('/blog/content-drafts/{draft}/approve', [BlogController::class, 'approveDraft'])
        ->middleware('plan:seo_cms')
        ->name('blog.content.approve');
    Route::post('/blog/content-drafts/{draft}/publish', [BlogController::class, 'publishDraft'])
        ->middleware('plan:seo_cms')
        ->name('blog.content.publish');
    Route::post('/blog/sites/{site}/sync', [BlogController::class, 'syncBlogPosts'])
        ->name('blog.posts.sync');
    Route::post('/blog/posts/{post}/share', [BlogController::class, 'shareBlogPost'])
        ->name('blog.posts.share');

    Route::get('/ai', function () {
        return redirect()->route('social.index', ['view' => 'compose']);
    })->name('ai.index');
    Route::post('/ai/blog-outline', [AiStudioController::class, 'blogOutline'])
        ->middleware(['throttle:20,1', 'plan:ai'])
        ->name('ai.blog-outline');
    Route::post('/ai/seo-metas', [AiStudioController::class, 'seoMetas'])
        ->middleware(['throttle:20,1', 'plan:ai'])
        ->name('ai.seo-metas');

    Route::post('/social/compose-ai', [SocialController::class, 'composeWithAi'])
        ->middleware(['throttle:20,1', 'plan:ai'])
        ->name('social.compose.ai');
    Route::delete('/social/compose-ai/prompt-history', [SocialController::class, 'clearComposePromptHistory'])
        ->name('social.compose.prompt-history.clear');

    Route::get('/channels', [ChannelsController::class, 'index'])->name('channels.index');
    Route::post('/channels', [ChannelsController::class, 'store'])
        ->middleware('throttle:30,1')
        ->name('channels.store');
    Route::get('/email', [ChannelsController::class, 'index'])->name('email.index');
    Route::post('/email', [ChannelsController::class, 'storeEmail'])
        ->middleware('throttle:30,1')
        ->name('email.store');
    Route::post('/email/templates', [ChannelsController::class, 'storeEmailTemplate'])
        ->middleware('throttle:30,1')
        ->name('email.templates.store');
    Route::patch('/email/templates/{template}', [ChannelsController::class, 'updateEmailTemplate'])
        ->name('email.templates.update');
    Route::post('/channels/templates', [ChannelsController::class, 'storeTemplate'])
        ->middleware('throttle:30,1')
        ->name('channels.templates.store');
    Route::patch('/channels/templates/{template}', [ChannelsController::class, 'updateTemplate'])
        ->name('channels.templates.update');
    Route::delete('/channels/templates/{template}', [ChannelsController::class, 'destroyTemplate'])
        ->name('channels.templates.destroy');
    Route::post('/channels/{campaign}/send', [ChannelsController::class, 'send'])
        ->middleware(['throttle:20,1', 'plan:channel_send'])
        ->name('channels.send');
    Route::delete('/channels/{campaign}', [ChannelsController::class, 'destroy'])->name('channels.destroy');

    Route::get('/whatsapp', [WhatsAppController::class, 'index'])->name('whatsapp.index');
    Route::put('/whatsapp/setup', [WhatsAppController::class, 'saveSetup'])->name('whatsapp.setup');
    Route::put('/whatsapp/chatbot', [WhatsAppController::class, 'saveChatbot'])->name('whatsapp.chatbot');
    Route::post('/whatsapp/embedded-signup', [WhatsAppController::class, 'embeddedSignup'])
        ->middleware('throttle:10,1')
        ->name('whatsapp.embedded-signup');
    Route::post('/whatsapp/register-number', [WhatsAppController::class, 'registerNumber'])
        ->middleware('throttle:10,1')
        ->name('whatsapp.register-number');
    Route::post('/whatsapp/conversations', [WhatsAppController::class, 'start'])
        ->middleware('throttle:40,1')
        ->name('whatsapp.conversations.start');
    Route::post('/whatsapp/conversations/{conversation}/reply', [WhatsAppController::class, 'reply'])
        ->middleware('throttle:60,1')
        ->name('whatsapp.conversations.reply');
    Route::post('/whatsapp/conversations/{conversation}/close', [WhatsAppController::class, 'close'])
        ->name('whatsapp.conversations.close');
    Route::post('/whatsapp/conversations/{conversation}/assign', [WhatsAppController::class, 'assign'])
        ->middleware('throttle:60,1')
        ->name('whatsapp.conversations.assign');
    Route::post('/whatsapp/campaigns/lead-groups', [WhatsAppController::class, 'storeCampaignLeadGroup'])
        ->middleware('throttle:30,1')
        ->name('whatsapp.campaigns.lead-groups.store');
    Route::post('/whatsapp/campaigns/lead-groups/{group}/import', [WhatsAppController::class, 'importCampaignLeads'])
        ->middleware('throttle:10,1')
        ->name('whatsapp.campaigns.lead-groups.import');
    Route::get('/whatsapp/campaigns/lead-groups/{group}/members', [WhatsAppController::class, 'campaignLeadGroupMembers'])
        ->middleware('throttle:120,1')
        ->name('whatsapp.campaigns.lead-groups.members');
    Route::post('/whatsapp/campaigns/lead-groups/{group}/members', [WhatsAppController::class, 'storeCampaignLeadGroupMember'])
        ->middleware('throttle:60,1')
        ->name('whatsapp.campaigns.lead-groups.members.store');
    Route::patch('/whatsapp/campaigns/lead-groups/{group}/members/{lead}', [WhatsAppController::class, 'updateCampaignLeadGroupMember'])
        ->middleware('throttle:60,1')
        ->name('whatsapp.campaigns.lead-groups.members.update');
    Route::delete('/whatsapp/campaigns/lead-groups/{group}/members/{lead}', [WhatsAppController::class, 'destroyCampaignLeadGroupMember'])
        ->middleware('throttle:60,1')
        ->name('whatsapp.campaigns.lead-groups.members.destroy');
    Route::post('/whatsapp/campaigns/audience-preview', [WhatsAppController::class, 'audiencePreview'])
        ->middleware('throttle:120,1')
        ->name('whatsapp.campaigns.audience-preview');
    Route::delete('/whatsapp/campaigns/lead-groups/{group}', [WhatsAppController::class, 'destroyCampaignLeadGroup'])
        ->name('whatsapp.campaigns.lead-groups.destroy');
    Route::post('/whatsapp/templates', [WhatsAppController::class, 'storeTemplate'])
        ->middleware('throttle:30,1')
        ->name('whatsapp.templates.store');
    Route::post('/whatsapp/templates/{template}/sync-meta', [WhatsAppController::class, 'syncTemplateStatus'])
        ->middleware('throttle:30,1')
        ->name('whatsapp.templates.sync-meta');
    Route::get('/whatsapp/templates/{template}/media', [WhatsAppController::class, 'templateMedia'])
        ->name('whatsapp.templates.media');
    Route::patch('/whatsapp/templates/{template}', [WhatsAppController::class, 'updateTemplate'])
        ->name('whatsapp.templates.update');
    Route::delete('/whatsapp/templates/{template}', [WhatsAppController::class, 'destroyTemplate'])
        ->name('whatsapp.templates.destroy');

    Route::get('/settings', [SettingsController::class, 'index'])->name('settings.index');
    Route::post('/account/team/invite', [AccountTeamController::class, 'invite'])->name('account.team.invite');
    Route::put('/account/team/{user}/workspaces', [AccountTeamController::class, 'syncWorkspaces'])->name('account.team.workspaces');
    Route::redirect('/integrations', '/settings?tab=providers')->name('integrations.index');
    Route::put('/integrations/{provider}', [IntegrationsController::class, 'update'])->name('integrations.update');
    Route::post('/integrations/{provider}/disconnect', [IntegrationsController::class, 'disconnect'])->name('integrations.disconnect');
    Route::delete('/integrations/{provider}', [IntegrationsController::class, 'destroy'])->name('integrations.destroy');
    Route::post('/integrations/email-test', [IntegrationsController::class, 'testEmail'])
        ->middleware('throttle:6,1')
        ->name('integrations.email-test');

    Route::get('/crm', [CrmController::class, 'index'])->name('crm.index');
    Route::post('/crm', [CrmController::class, 'store'])->name('crm.store');
    Route::get('/crm/{lead}', [CrmController::class, 'show'])->name('crm.show');
    Route::patch('/crm/{lead}', [CrmController::class, 'update'])->name('crm.update');
    Route::delete('/crm/{lead}', [CrmController::class, 'destroy'])->name('crm.destroy');
    Route::post('/crm/{lead}/notes', [CrmController::class, 'storeNote'])->name('crm.notes.store');
    Route::post('/crm/{lead}/whatsapp', [CrmController::class, 'openWhatsApp'])->name('crm.whatsapp.open');
    Route::post('/crm/{lead}/score', [CrmController::class, 'score'])->name('crm.score');
    Route::post('/crm/{lead}/follow-up', [CrmController::class, 'suggestFollowUp'])->name('crm.follow-up');
    Route::get('/crm/{lead}/attachments/{attachment}/download', [CrmController::class, 'downloadAttachment'])->name('crm.attachments.download');
    Route::delete('/crm/{lead}/attachments/{attachment}', [CrmController::class, 'destroyAttachment'])->name('crm.attachments.destroy');

    Route::get('/analytics', [AnalyticsController::class, 'index'])->name('analytics.index');

    Route::get('/billing', [BillingController::class, 'index'])->name('billing.index');
    Route::post('/billing/plan', [BillingController::class, 'updatePlan'])->name('billing.plan');
    Route::post('/billing/credits/recharge', [BillingController::class, 'recharge'])->name('billing.credits.recharge');
    Route::post('/billing/cancel', [BillingController::class, 'cancel'])->name('billing.cancel');

    Route::get('/funnels', [FunnelController::class, 'index'])->name('funnels.index');
    Route::post('/funnels', [FunnelController::class, 'store'])->name('funnels.store');
    Route::patch('/funnels/{funnel}', [FunnelController::class, 'update'])->name('funnels.update');
    Route::delete('/funnels/{funnel}', [FunnelController::class, 'destroy'])->name('funnels.destroy');

    Route::get('/workspaces', [WorkspacePageController::class, 'index'])->name('workspaces.index');
    Route::post('/workspaces', [WorkspacePageController::class, 'store'])->name('workspaces.store');
    Route::post('/workspaces/{workspace}/switch', [WorkspacePageController::class, 'switch'])->name('workspaces.switch');
    Route::patch('/workspaces/{workspace}/profile', [WorkspacePageController::class, 'updateProfile'])->name('workspaces.profile.update');
    Route::put('/workspaces/{workspace}/crm-lead-fields', [WorkspacePageController::class, 'updateCrmLeadCustomFields'])->name('workspaces.crm-lead-fields.update');
    Route::post('/workspaces/{workspace}/members', [WorkspacePageController::class, 'storeMember'])->name('workspaces.members.store');
    Route::patch('/workspaces/{workspace}/members/{userId}', [WorkspacePageController::class, 'updateMember'])->name('workspaces.members.update');
    Route::delete('/workspaces/{workspace}/members/{userId}', [WorkspacePageController::class, 'destroyMember'])->name('workspaces.members.destroy');
    Route::put('/workspaces/{workspace}/modules', [WorkspacePageController::class, 'updateModules'])->name('workspaces.modules.update');
    Route::put('/workspaces/{workspace}/social-platforms', [WorkspacePageController::class, 'updateSocialPlatforms'])->name('workspaces.social-platforms.update');
    Route::put('/workspaces/{workspace}/members/{userId}/modules', [WorkspacePageController::class, 'updateMemberModules'])->name('workspaces.members.modules.update');
});

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';
