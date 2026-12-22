@extends('layouts.app')

@section('content')
<section class="mb-6">
    <h1 class="text-2xl font-bold text-slate-900 mb-1">Offres d'emploi & Stages au Togo</h1>
    <p class="text-sm text-slate-600">Toutes les opportunités agrégées en un seul endroit.</p>
</section>

<form method="GET" action="{{ route('jobs.index') }}" class="bg-white p-4 rounded-xl shadow-sm border border-slate-200 mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
    <input
        type="text"
        name="q"
        value="{{ request('q') }}"
        placeholder="Mot-clé, poste, entreprise..."
        class="lg:col-span-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
    >

    <select name="job_type" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
        <option value="">Tous les contrats</option>
        @foreach(['Stage', 'CDI', 'CDD', 'Freelance', 'Autre'] as $type)
            <option value="{{ $type }}" @selected(request('job_type') === $type)>{{ $type }}</option>
        @endforeach
    </select>

    <select name="location" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
        <option value="">Toutes les villes</option>
        @foreach($locations as $loc)
            <option value="{{ $loc }}" @selected(request('location') === $loc)>{{ $loc }}</option>
        @endforeach
    </select>

    <div class="flex gap-2">
        <button type="submit" class="flex-1 bg-emerald-700 hover:bg-emerald-800 text-white font-medium text-sm px-4 py-2 rounded-lg transition">
            Filtrer
        </button>
        @if(request()->hasAny(['q', 'job_type', 'location', 'category']))
            <a href="{{ route('jobs.index') }}" class="px-3 py-2 text-sm text-slate-600 hover:text-slate-900 border border-slate-300 rounded-lg">
                Reset
            </a>
        @endif
    </div>
</form>

@if($jobs->isEmpty())
    <div class="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500">
        Aucune offre ne correspond à vos critères pour le moment.
    </div>
@else
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        @foreach($jobs as $job)
            <article data-job-card="{{ $job->id }}" class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition flex flex-col justify-between">
                <div>
                    <div class="flex items-start justify-between gap-2 mb-2">
                        <span class="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full {{ $job->job_type === 'Stage' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800' }}">
                            {{ $job->job_type }}
                        </span>
                        <button
                            type="button"
                            data-fav-id="{{ $job->id }}"
                            onclick="toggleFavorite({{ $job->id }})"
                            class="text-xs px-2 py-0.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-50"
                        >
                            ☆ Favori
                        </button>
                    </div>

                    <h2 class="text-base font-semibold text-slate-900 mb-1">
                        <a href="{{ route('jobs.show', $job) }}" class="hover:text-emerald-700">
                            {{ $job->title }}
                        </a>
                    </h2>

                    <p class="text-sm text-slate-600 mb-2">
                        {{ $job->company ?? 'Entreprise confidentielle' }} • {{ $job->location ?? 'Togo' }}
                    </p>

                    @if($job->summary)
                        <p class="text-xs text-slate-500 line-clamp-2 mb-3">{{ $job->summary }}</p>
                    @endif
                </div>

                <div class="flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-100">
                    <span>
                        @if($job->deadline_at)
                            Expire le {{ $job->deadline_at->format('d/m/Y') }}
                        @else
                            Publié {{ optional($job->published_at)->diffForHumans() }}
                        @endif
                    </span>
                    <a href="{{ route('jobs.show', $job) }}" class="text-emerald-700 font-medium hover:underline">
                        Voir l'aperçu →
                    </a>
                </div>
            </article>
        @endforeach
    </div>

    <div class="mt-6">
        {{ $jobs->links() }}
    </div>
@endif
@endsection
