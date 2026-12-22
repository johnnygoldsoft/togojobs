@extends('layouts.app')

@section('title', 'Administration — TogoJobs')

@section('content')
<div class="flex items-center justify-between mb-6">
    <div>
        <h1 class="text-2xl font-bold text-slate-900">Tableau de bord Admin</h1>
        <p class="text-sm text-slate-600">Gestion des sources et suivi des collectes.</p>
    </div>
</div>

@if(session('status'))
    <div class="mb-6 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-sm">
        {{ session('status') }}
    </div>
@endif

<section class="bg-white rounded-xl border border-slate-200 shadow-sm mb-8 overflow-hidden">
    <div class="px-4 py-3 border-b border-slate-200 font-semibold text-slate-800">
        Sources configurées
    </div>
    <div class="overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                    <th class="px-4 py-3">Source</th>
                    <th class="px-4 py-3">Type</th>
                    <th class="px-4 py-3">Statut</th>
                    <th class="px-4 py-3">Offres</th>
                    <th class="px-4 py-3">Dernier run</th>
                    <th class="px-4 py-3 text-right">Action</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @foreach($sources as $source)
                    <tr>
                        <td class="px-4 py-3 font-medium text-slate-900">{{ $source->name }}</td>
                        <td class="px-4 py-3 uppercase text-xs text-slate-500">{{ $source->scraper_type }}</td>
                        <td class="px-4 py-3">
                            <span class="px-2 py-0.5 rounded-full text-xs {{ $source->is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600' }}">
                                {{ $source->is_active ? 'Active' : 'Inactive' }}
                            </span>
                        </td>
                        <td class="px-4 py-3">{{ $source->job_listings_count }}</td>
                        <td class="px-4 py-3 text-xs text-slate-500">
                            {{ $source->last_scraped_at ? $source->last_scraped_at->diffForHumans() : 'Jamais' }}
                        </td>
                        <td class="px-4 py-3 text-right">
                            <form method="POST" action="{{ route('admin.scrape', $source) }}">
                                @csrf
                                <button type="submit" class="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium px-3 py-1.5 rounded-lg">
                                    Lancer le scraping
                                </button>
                            </form>
                        </td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>
</section>

<section class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
    <div class="px-4 py-3 border-b border-slate-200 font-semibold text-slate-800">
        Historique des collectes (20 derniers)
    </div>
    <div class="overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                    <th class="px-4 py-3">Date</th>
                    <th class="px-4 py-3">Source</th>
                    <th class="px-4 py-3">Statut</th>
                    <th class="px-4 py-3">Trouvées</th>
                    <th class="px-4 py-3">Créées</th>
                    <th class="px-4 py-3">Erreur</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($logs as $log)
                    <tr>
                        <td class="px-4 py-3 text-xs text-slate-500">{{ $log->executed_at->format('d/m/Y H:i') }}</td>
                        <td class="px-4 py-3 font-medium">{{ $log->source?->name ?? '-' }}</td>
                        <td class="px-4 py-3">
                            <span class="px-2 py-0.5 rounded-full text-xs {{ $log->status === 'success' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800' }}">
                                {{ $log->status }}
                            </span>
                        </td>
                        <td class="px-4 py-3">{{ $log->items_found }}</td>
                        <td class="px-4 py-3">{{ $log->items_created }}</td>
                        <td class="px-4 py-3 text-xs text-rose-600">{{ $log->error_message ?? '-' }}</td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="6" class="px-4 py-6 text-center text-slate-500">Aucun log enregistré.</td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>
</section>
@endsection
