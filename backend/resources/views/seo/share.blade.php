<!doctype html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $title }}</title>
    <meta name="description" content="{{ $description }}">
    <link rel="canonical" href="{{ $canonical }}">
    <meta property="og:type" content="{{ $type }}">
    <meta property="og:site_name" content="{{ $siteName ?? 'Kekeli Emploi' }}">
    <meta property="og:title" content="{{ $title }}">
    <meta property="og:description" content="{{ $description }}">
    <meta property="og:url" content="{{ $url }}">
    @if (! empty($image))
        <meta property="og:image" content="{{ $image }}">
    @endif
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="{{ $title }}">
    <meta name="twitter:description" content="{{ $description }}">
    @if (! empty($image))
        <meta name="twitter:image" content="{{ $image }}">
    @endif
    <meta http-equiv="refresh" content="0;url={{ $redirectTo }}">
    <script>window.location.replace(@json($redirectTo));</script>
</head>
<body>
    <p>Redirection vers <a href="{{ $redirectTo }}">{{ $title }}</a>…</p>
</body>
</html>
