<?php

use App\Http\Controllers\Api\AdminApiController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CvMatchController;
use App\Http\Controllers\Api\JobController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Middleware\EnsureIsAdmin;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/jobs', [JobController::class, 'index']);
Route::get('/jobs/{job}', [JobController::class, 'show']);
Route::post('/cv/match', CvMatchController::class);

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
