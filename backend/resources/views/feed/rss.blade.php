<?php echo '<?xml version="1.0" encoding="UTF-8"?>'; ?>
<rss version="2.0">
    <channel>
        <title>{{ trim((string) \App\Models\SiteSetting::query()->where('key', 'site_name')->value('value')) ?: 'Kekeli Emploi' }} — Offres d'emploi et stages au Togo</title>
        <link>{{ url('/') }}</link>
        <description>Dernières offres d'emploi et de stages agrégées au Togo.</description>
        <language>fr</language>
        @foreach($jobs as $job)
        <item>
            <title><![CDATA[{{ $job->title }} ({{ $job->job_type }})]]></title>
            <link>{{ route('jobs.show', $job) }}</link>
            <guid isPermaLink="true">{{ route('jobs.show', $job) }}</guid>
            <pubDate>{{ optional($job->published_at ?? $job->created_at)->toRssString() }}</pubDate>
            <description><![CDATA[{{ $job->company ? $job->company . ' — ' : '' }}{{ $job->location ?? 'Togo' }}. {{ $job->summary }}]]></description>
        </item>
        @endforeach
    </channel>
</rss>
