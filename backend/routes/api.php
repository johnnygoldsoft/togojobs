<?php

use App\Http\Controllers\Api\AdminApiController;
use App\Http\Controllers\Api\ArticleController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CvMatchController;
use App\Http\Controllers\Api\JobController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\SettingController;
use App\Http\Middleware\EnsureIsAdmin;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/jobs', [JobController::class, 'index']);
Route::get('/jobs/{job}', [JobController::class, 'show']);
Route::post('/cv/match', CvMatchController::class);

Route::get('/articles', [ArticleController::class, 'index']);
Route::get('/articles/{slug}', [ArticleController::class, 'show']);
Route::get('/settings/public', [SettingController::class, 'publicSettings']);

Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'me']);
    });
});

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/profile', [ProfileController::class, 'show']);
    Route::patch('/profile', [ProfileController::class, 'update']);
    Route::post('/profile/cv', [ProfileController::class, 'uploadCv']);
    Route::delete('/profile/cv', [ProfileController::class, 'deleteCv']);
    Route::get('/profile/matches', [ProfileController::class, 'matches']);

    Route::post('/favorites/{job}', [ProfileController::class, 'addFavorite']);
    Route::delete('/favorites/{job}', [ProfileController::class, 'removeFavorite']);
});

Route::prefix('admin')->middleware(['auth:sanctum', EnsureIsAdmin::class])->group(function () {
    Route::get('/stats', [AdminApiController::class, 'stats']);
    Route::post('/sources', [AdminApiController::class, 'storeSource']);
    Route::patch('/sources/{source}/toggle', [AdminApiController::class, 'toggleSource']);
    Route::delete('/sources/{source}', [AdminApiController::class, 'deleteSource']);
    Route::post('/sources/{source}/scrape', [AdminApiController::class, 'scrapeSource']);
    Route::post('/articles', [ArticleController::class, 'store']);
    Route::delete('/articles/{article}', [ArticleController::class, 'destroy']);
    Route::get('/settings', [SettingController::class, 'adminIndex']);
    Route::put('/settings', [SettingController::class, 'adminUpdate']);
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
