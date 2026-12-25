@extends('layouts.app')

@section('title', $job->title . ' — ' . (trim((string) \App\Models\SiteSetting::query()->where('key', 'site_name')->value('value')) ?: 'Kekeli Emploi'))

@section('content')
<div class="mb-4">
    <a href="{{ route('jobs.index') }}" class="text-sm text-emerald-700 hover:underline">← Retour aux offres</a>
</div>

<article class="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
    <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <span class="inline-block text-xs font-semibold px-3 py-1 rounded-full {{ $job->job_type === 'Stage' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800' }}">
            {{ $job->job_type }}
        </span>

        <button
            type="button"
            data-fav-id="{{ $job->id }}"
            onclick="toggleFavorite({{ $job->id }})"
            class="text-xs px-3 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
        >
            ☆ Favori
        </button>
    </div>

    <h1 class="text-2xl font-bold text-slate-900 mb-2">{{ $job->title }}</h1>

    <div class="text-sm text-slate-600 flex flex-wrap gap-x-4 gap-y-1 mb-6">
        <span><strong>Entreprise :</strong> {{ $job->company ?? 'Non précisée' }}</span>
        <span><strong>Lieu :</strong> {{ $job->location ?? 'Togo' }}</span>
        @if($job->category)
            <span><strong>Domaine :</strong> {{ $job->category }}</span>
        @endif
        @if($job->deadline_at)
            <span><strong>Date limite :</strong> {{ $job->deadline_at->format('d/m/Y') }}</span>
        @endif
    </div>

    <div class="prose prose-sm max-w-none text-slate-700 mb-6 bg-slate-50 p-4 rounded-lg border border-slate-100">
        <h2 class="text-sm font-semibold text-slate-800 mb-2">Aperçu de l'offre</h2>
        <p>{{ $job->summary ?: 'Consultez les détails complets directement sur le site source.' }}</p>
    </div>

    <a
        href="{{ $job->source_url }}"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center justify-center w-full sm:w-auto bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm px-6 py-3 rounded-lg transition"
    >
        Voir l'offre / Postuler sur {{ $job->source?->name ?? 'la source' }} ↗
    </a>
</article>
@endsection
