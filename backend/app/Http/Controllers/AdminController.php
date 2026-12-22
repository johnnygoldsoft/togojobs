<?php

namespace App\Http\Controllers;

use App\Models\ScrapeLog;
use App\Models\Source;
use App\Services\ScraperManager;
use Illuminate\Http\RedirectResponse;
use Illuminate\View\View;

class AdminController extends Controller
{
    public function index(): View
    {
        $sources = Source::query()
            ->withCount('jobListings')
            ->orderBy('name')
            ->get();

        $logs = ScrapeLog::query()
            ->with('source')
            ->orderByDesc('executed_at')
            ->limit(20)
            ->get();

        return view('admin.dashboard', compact('sources', 'logs'));
    }

    public function scrape(Source $source, ScraperManager $manager): RedirectResponse
    {
        $log = $manager->scrapeSource($source);

        $message = $log->status === 'success'
            ? "Scraping de {$source->name} terminé : {$log->items_found} trouvées, {$log->items_created} ajoutées."
            : "Erreur lors du scraping de {$source->name} : {$log->error_message}";

        return redirect()->route('admin.dashboard')->with('status', $message);
    }
}
