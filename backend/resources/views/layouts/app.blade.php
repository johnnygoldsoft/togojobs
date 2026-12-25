@php
    $siteName = trim((string) \App\Models\SiteSetting::query()->where('key', 'site_name')->value('value')) ?: 'Kekeli Emploi';
    $brandParts = preg_split('/\s+/', $siteName) ?: [];
    $brandLast = count($brandParts) > 1 ? array_pop($brandParts) : '';
    $brandFirst = implode(' ', $brandParts) ?: $siteName;
@endphp
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>@yield('title', $siteName.' — Emplois & Stages au Togo')</title>
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-50 text-slate-900 min-h-screen flex flex-col">
    <header class="bg-emerald-700 text-white shadow-sm sticky top-0 z-20">
        <div class="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
            <a href="{{ route('jobs.index') }}" class="text-xl font-bold tracking-tight">
                {{ $brandFirst }}@if($brandLast) <span class="text-amber-300">{{ $brandLast }}</span>@endif
            </a>
            <nav class="flex items-center gap-4 text-sm font-medium">
                <a href="{{ route('jobs.index') }}" class="hover:text-amber-200">Offres</a>
                <a href="{{ route('jobs.index', ['job_type' => 'Stage']) }}" class="hover:text-amber-200">Stages</a>
                <button type="button" id="favorites-filter-btn" class="hover:text-amber-200 flex items-center gap-1">
                    <span>Favoris</span>
                    <span id="favorites-count" class="bg-amber-400 text-slate-900 text-xs font-bold px-1.5 py-0.5 rounded-full">0</span>
                </button>
            </nav>
        </div>
    </header>

    <main class="flex-1 max-w-5xl w-full mx-auto px-4 py-6">
        @yield('content')
    </main>

    <footer class="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        {{ $siteName }} &copy; {{ date('Y') }} — Agrégateur d'offres d'emploi et de stages au Togo.
    </footer>

    <script>
        const FAV_KEY = 'togojobs_favorites';

        function getFavorites() {
            try {
                return JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
            } catch {
                return [];
            }
        }

        function saveFavorites(ids) {
            localStorage.setItem(FAV_KEY, JSON.stringify(ids));
            updateFavoritesUI();
        }

        function toggleFavorite(id) {
            const favs = getFavorites();
            const idx = favs.indexOf(id);
            if (idx === -1) {
                favs.push(id);
            } else {
                favs.splice(idx, 1);
            }
            saveFavorites(favs);
        }

        function updateFavoritesUI() {
            const favs = getFavorites();
            const countEl = document.getElementById('favorites-count');
            if (countEl) countEl.textContent = favs.length;

            document.querySelectorAll('[data-fav-id]').forEach(btn => {
                const id = Number(btn.getAttribute('data-fav-id'));
                const isFav = favs.includes(id);
                btn.textContent = isFav ? '★ Sauvegardé' : '☆ Favori';
                btn.classList.toggle('text-amber-600', isFav);
                btn.classList.toggle('border-amber-400', isFav);
            });
        }

        document.addEventListener('DOMContentLoaded', () => {
            updateFavoritesUI();

            const filterBtn = document.getElementById('favorites-filter-btn');
            if (filterBtn) {
                filterBtn.addEventListener('click', () => {
                    const favs = getFavorites();
                    const cards = document.querySelectorAll('[data-job-card]');
                    if (!cards.length) {
                        window.location.href = '{{ route('jobs.index') }}';
                        return;
                    }
                    const active = filterBtn.dataset.active === '1';
                    filterBtn.dataset.active = active ? '0' : '1';
                    cards.forEach(card => {
                        const id = Number(card.getAttribute('data-job-card'));
                        card.style.display = (!active && !favs.includes(id)) ? 'none' : '';
                    });
                });
            }
        });
    </script>
</body>
</html>
