# SeptOpus TV — V2

Playlist M3U de chaînes de télévision gratuites, conçue pour OpenTV et Televizo sur Google TV.

**URL principale (inchangée)** : https://raw.githubusercontent.com/AhmeZey7/Septopus-TV/main/SeptOpus_TV.m3u

**Guide XMLTV** : https://doubo.tv/epg/doubo.xml.gz (également indiqué dans les en-têtes x-tvg-url et url-tvg de la playlist).

## Classement

Le Sénégal apparaît en premier, suivi des réseaux sportifs (FIFA+, beIN SPORTS XTRA gratuit, football, auto-moto, etc.), de l'Afrique par pays, puis des autres pays. Les statistiques de la dernière édition se trouvent dans stats.json.

## Mise à jour

Le générateur Node.js utilise les listes publiques mises à jour en amont, sans téléchargement ni hébergement de vidéo. Il conserve une seule entrée par identifiant, écarte les liens signalés comme géobloqués, les liens temporaires avec jetons et les chaînes payantes connues. Une mise à jour quotidienne à 06:27 UTC est prévue par le workflow GitHub Actions. Il peut être lancé manuellement depuis Actions lorsqu'il est activé. En cas de panne d'une source ou de chute importante du catalogue, la dernière version est conservée.

Le guide EPG provient de Doubo et ne couvre que les chaînes pour lesquelles un guide public est disponible. Le contrôle effectué par les sources amont n'est pas un test depuis le Sénégal, et la disponibilité de chaque flux peut changer. Les chaînes payantes Canal+ et beIN Sports classiques ne sont pas proposées.

## Sources et attribution

- [Doubo Public Channel Directory](https://github.com/streamline-iptv/iptv-playlists) (CC BY 4.0 pour la sélection de liens et les données d'index). Adaptation : filtrage, classement et dédoublonnage. Licence : https://creativecommons.org/licenses/by/4.0/.
- [Free-TV/IPTV](https://github.com/Free-TV/IPTV) : répertoire de chaînes gratuites utilisé pour le recoupement de liens.
- [AdeelWajid/iptv_validated_list](https://github.com/AdeelWajid/iptv_validated_list) et [Nexonic IPTV](https://github.com/nexonic-technologies/nexonic-iptv) : sources de vérification complémentaires, uniquement pour la sélection revue ou les diffuseurs/chaînes gratuites retenus par le filtre.

Ce dépôt n'héberge aucun programme audiovisuel et ne donne accès à aucun abonnement payant. Les droits appartiennent aux diffuseurs. En cas de problème de droits ou de lien incorrect, ouvrir une issue pour demander son retrait.
