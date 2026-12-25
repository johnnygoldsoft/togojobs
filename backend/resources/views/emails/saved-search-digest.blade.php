<!doctype html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Nouvelles offres — {{ $siteName }}</title>
</head>
<body style="margin:0;padding:0;background:#f6f4ee;font-family:Arial,Helvetica,sans-serif;color:#1c1b18;">
    <div style="max-width:620px;margin:0 auto;padding:28px 16px;">
        <div style="background:#ffffff;border:1px solid #e6e1d3;border-radius:12px;padding:28px;">
            <p style="margin:0;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#1f513f;font-weight:700;">
                {{ $siteName }}
            </p>
            <h1 style="margin:10px 0 0;font-size:22px;line-height:1.3;color:#1c1b18;">
                {{ $jobs->count() }} nouvelle{{ $jobs->count() > 1 ? 's' : '' }} offre{{ $jobs->count() > 1 ? 's' : '' }} pour « {{ $search->label }} »
            </h1>
            <p style="margin:10px 0 0;font-size:14px;line-height:1.6;color:#5d5a52;">
                Voici les offres publiées récemment qui correspondent à votre recherche enregistrée.
            </p>

            <div style="margin-top:22px;">
                @foreach ($jobs as $job)
                    <div style="padding:16px 0;border-top:1px solid #eee9dc;">
                        <a href="{{ $frontendUrl }}/offres/{{ $job->id }}" style="font-size:16px;font-weight:700;color:#1c1b18;text-decoration:none;">
                            {{ $job->title }}
                        </a>
                        <p style="margin:6px 0 0;font-size:13px;color:#5d5a52;">
                            {{ $job->company ?: 'Entreprise confidentielle' }}
                            @if ($job->location) · {{ $job->location }} @endif
                            · {{ $job->job_type }}
                        </p>
                        @if ($job->summary)
                            <p style="margin:6px 0 0;font-size:13px;line-height:1.55;color:#5d5a52;">
                                {{ \Illuminate\Support\Str::limit($job->summary, 180) }}
                            </p>
                        @endif
                        <p style="margin:10px 0 0;">
                            <a href="{{ $frontendUrl }}/offres/{{ $job->id }}" style="display:inline-block;background:#1f513f;color:#ffffff;font-size:13px;font-weight:700;text-decoration:none;padding:8px 14px;border-radius:8px;">
                                Voir l’offre
                            </a>
                        </p>
                    </div>
                @endforeach
            </div>

            <p style="margin:22px 0 0;font-size:13px;line-height:1.6;color:#5d5a52;">
                Retrouvez toutes vos alertes et votre suivi de candidatures depuis votre espace personnel.
            </p>
            <p style="margin:10px 0 0;">
                <a href="{{ $frontendUrl }}/mon-espace/alertes" style="font-size:13px;font-weight:700;color:#1f513f;text-decoration:underline;">
                    Gérer mes alertes
                </a>
            </p>
        </div>
        <p style="margin:16px 4px 0;font-size:11px;line-height:1.6;color:#8a857a;text-align:center;">
            Vous recevez cet e-mail car vous avez créé une alerte sur {{ $siteName }}.
            <a href="{{ $unsubscribeUrl }}" style="color:#8a857a;text-decoration:underline;">Ne plus recevoir cette alerte</a>
        </p>
    </div>
</body>
</html>
