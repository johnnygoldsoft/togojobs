<!doctype html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <title>Test de configuration e-mail — {{ $siteName }}</title>
</head>
<body style="margin:0;padding:0;background:#f6f4ee;font-family:Arial,Helvetica,sans-serif;color:#1c1b18;">
    <div style="max-width:560px;margin:0 auto;padding:28px 16px;">
        <div style="background:#ffffff;border:1px solid #e6e1d3;border-radius:12px;padding:28px;">
            <p style="margin:0;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#1f513f;font-weight:700;">
                {{ $siteName }}
            </p>
            <h1 style="margin:10px 0 0;font-size:21px;line-height:1.3;color:#1c1b18;">
                Votre configuration e-mail fonctionne
            </h1>
            <p style="margin:12px 0 0;font-size:14px;line-height:1.65;color:#5d5a52;">
                Cet e-mail a été envoyé depuis l’espace d’administration de {{ $siteName }} pour vérifier le
                fournisseur d’envoi configuré. Les alertes de recherche et les e-mails de test utiliseront
                désormais ce réglage.
            </p>
            <p style="margin:14px 0 0;font-size:12px;color:#8a857a;">Envoyé le {{ $sentAt }}.</p>
        </div>
    </div>
</body>
</html>
