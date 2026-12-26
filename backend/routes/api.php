<?php

use App\Http\Controllers\Api\AdminApiController;
use App\Http\Controllers\Api\AdminMailController;
use App\Http\Controllers\Api\AdminReportController;
use App\Http\Controllers\Api\AnalyticsController;
use App\Http\Controllers\Api\ApplicationController;
use App\Http\Controllers\Api\ArticleCategoryController;
use App\Http\Controllers\Api\ArticleController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CvMatchController;
use App\Http\Controllers\Api\JobController;
use App\Http\Controllers\Api\ObservatoryController;
use App\Http\Controllers\Api\PreparationController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\SavedSearchController;
use App\Http\Controllers\Api\SettingController;
use App\Http\Middleware\EnsureIsAdmin;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/jobs', [JobController::class, 'index']);
Route::get('/jobs/{job}', [JobController::class, 'show']);
Route::get('/jobs/{job}/preparation', [PreparationController::class, 'show'])->middleware('throttle:60,1');
Route::post('/jobs/{job}/report', [ReportController::class, 'store'])->middleware('throttle:10,1');
Route::post('/saved-searches/unsubscribe/{token}', [SavedSearchController::class, 'unsubscribe'])->middleware('throttle:30,1');
Route::post('/cv/match', CvMatchController::class)->middleware('throttle:6,1');
Route::get('/observatory', [ObservatoryController::class, 'overview']);

Route::get('/articles', [ArticleController::class, 'index']);
Route::get('/articles/{slug}', [ArticleController::class, 'show']);
Route::post('/articles/{slug}/share', [ArticleController::class, 'share'])->middleware('throttle:60,1');
Route::get('/article-categories', [ArticleCategoryController::class, 'index']);
Route::get('/settings/public', [SettingController::class, 'publicSettings']);
Route::post('/analytics/track', [AnalyticsController::class, 'track'])->middleware('throttle:120,1');

Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'me']);
    });
});

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/profile', [ProfileController::class, 'show']);
    Route::patch('/profile', [ProfileController::class, 'update']);
    Route::post('/profile/password', [ProfileController::class, 'changePassword']);
    Route::post('/profile/cv', [ProfileController::class, 'uploadCv'])->middleware('throttle:10,1');
    Route::delete('/profile/cv', [ProfileController::class, 'deleteCv']);
    Route::get('/profile/matches', [ProfileController::class, 'matches'])->middleware('throttle:60,1');

    Route::post('/favorites/{job}', [ProfileController::class, 'addFavorite']);
    Route::delete('/favorites/{job}', [ProfileController::class, 'removeFavorite']);

    Route::get('/applications', [ApplicationController::class, 'index']);
    Route::post('/applications', [ApplicationController::class, 'store']);
    Route::patch('/applications/{application}', [ApplicationController::class, 'update']);
    Route::delete('/applications/{application}', [ApplicationController::class, 'destroy']);

    Route::get('/saved-searches', [SavedSearchController::class, 'index']);
    Route::post('/saved-searches', [SavedSearchController::class, 'store']);
    Route::patch('/saved-searches/{savedSearch}', [SavedSearchController::class, 'update']);
    Route::delete('/saved-searches/{savedSearch}', [SavedSearchController::class, 'destroy']);
});

Route::prefix('admin')->middleware(['auth:sanctum', EnsureIsAdmin::class])->group(function () {
    Route::get('/stats', [AdminApiController::class, 'stats']);
    Route::post('/sources', [AdminApiController::class, 'storeSource']);
    Route::patch('/sources/{source}/toggle', [AdminApiController::class, 'toggleSource']);
    Route::delete('/sources/{source}', [AdminApiController::class, 'deleteSource']);
    Route::post('/sources/{source}/scrape', [AdminApiController::class, 'scrapeSource']);

    Route::get('/reports', [AdminReportController::class, 'index']);
    Route::patch('/reports/{report}', [AdminReportController::class, 'update']);

    Route::get('/jobs', [AdminApiController::class, 'jobs']);
    Route::patch('/jobs/{job}/status', [AdminApiController::class, 'updateJobStatus']);
    Route::patch('/jobs/{job}/verification', [AdminApiController::class, 'updateJobVerification']);
    Route::delete('/jobs/{job}', [AdminApiController::class, 'deleteJob']);

    Route::get('/articles', [ArticleController::class, 'adminIndex']);
    Route::post('/articles', [ArticleController::class, 'store']);
    Route::put('/articles/{article}', [ArticleController::class, 'update']);
    Route::delete('/articles/{article}', [ArticleController::class, 'destroy']);

    Route::post('/article-categories', [ArticleCategoryController::class, 'store']);
    Route::put('/article-categories/{category}', [ArticleCategoryController::class, 'update']);
    Route::delete('/article-categories/{category}', [ArticleCategoryController::class, 'destroy']);

    Route::get('/analytics', [AnalyticsController::class, 'overview']);

    Route::get('/settings', [SettingController::class, 'adminIndex']);
    Route::put('/settings', [SettingController::class, 'adminUpdate']);

    Route::get('/mail-settings', [AdminMailController::class, 'index']);
    Route::put('/mail-settings', [AdminMailController::class, 'update']);
    Route::post('/mail-settings/test', [AdminMailController::class, 'sendTest']);
});

Route::get('/health', function () {
    try {
        DB::connection()->getPdo();

        return response()->json([
            'status' => 'ok',
            'database' => 'connected',
        ]);
    } catch (\Throwable) {
        return response()->json([
            'status' => 'error',
            'database' => 'disconnected',
        ], 503);
    }
});
