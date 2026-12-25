<?php

use App\Http\Controllers\FeedController;
use App\Http\Controllers\JobController;
use App\Http\Controllers\SeoController;
use Illuminate\Support\Facades\Route;

Route::get('/', [JobController::class, 'index'])->name('jobs.index');
Route::get('/jobs/{job}', [JobController::class, 'show'])->name('jobs.show');
Route::get('/feed', FeedController::class)->name('jobs.feed');

Route::get('/sitemap.xml', [SeoController::class, 'sitemap'])->name('seo.sitemap');
Route::get('/robots.txt', [SeoController::class, 'robots'])->name('seo.robots');
Route::get('/share/jobs/{job}', [SeoController::class, 'shareJob'])->name('seo.share.job');
Route::get('/share/articles/{slug}', [SeoController::class, 'shareArticle'])->name('seo.share.article');
