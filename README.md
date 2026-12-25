# SeptOpus TV — V2

Playlist M3U de chaînes de télévision gratuites, conçue pour OpenTV et Televizo sur Google TV.

**URL principale (inchangée)** : https://raw.githubusercontent.com/AhmeZey7/Septopus-TV/main/SeptOpus_TV.m3u

**Guide XMLTV** : https://doubo.tv/epg/doubo.xml.gz (également indiqué dans les en-têtes x-tvg-url et url-tvg de la playlist).

## Classement

Les chaînes sénégalaises apparaissent en premier, réparties en groupes `Sénégal | Généralistes`, `Sénégal | Religieuses`, `Sénégal | Régionales et communautaires`, `Sénégal | Diaspora et langues nationales`, `Sénégal | Éducation et jeunesse` et `Sénégal | Culture, musique et divertissement`. Les catégories publiques, sportives et autres seront utilisées lorsqu'un flux public valide est disponible. Le Sénégal est suivi des réseaux sportifs (FIFA+, beIN SPORTS XTRA gratuit, football, auto-moto, etc.), de l'Afrique par pays, puis des autres pays. Les statistiques de la dernière édition se trouvent dans stats.json.

## Mise à jour

Le générateur Node.js utilise les listes publiques mises à jour en amont, sans téléchargement ni hébergement de vidéo. Pour le Sénégal, il interroge aussi `iptv-org/iptv/streams/sn.m3u` et `sources/senegal-public.m3u` (candidats publiés par les diffuseurs) ; il vérifie uniquement les manifestes HLS (principal et variante), exclut les flux signalés géobloqués et les liens signés, et retente une erreur transitoire. Les catégories et les liens validés sont recalculés à chaque actualisation. Il conserve une seule entrée par identifiant, écarte les liens signalés comme géobloqués, les liens temporaires avec jetons et les chaînes payantes connues. Une mise à jour quotidienne à 06:27 UTC est prévue par le workflow GitHub Actions. Il peut être lancé manuellement depuis Actions lorsqu'il est activé. En cas de panne d'une source ou de chute importante du catalogue, la dernière version est conservée.

Le guide EPG provient de Doubo et ne couvre que les chaînes pour lesquelles un guide public est disponible. Le contrôle effectué par les sources amont n'est pas un test depuis le Sénégal, et la disponibilité de chaque flux peut changer. Les chaînes payantes Canal+ et beIN Sports classiques ne sont pas proposées.

## Vérification des chaînes sénégalaises — 25 décembre 2026

- 10 chaînes (dont 4 nouvelles) ont présenté des manifestes HLS en direct accessibles avec progression des séquences : Africa 7, Amani TV, A2i TV, Islam Media TV, A2i Music, A2i Religion, Ahlou Sunnah TV, GMS TV, Louga TV et SenJeunes TV. Les manifestes de Louga TV peuvent être intermittents ; l'outil retente les erreurs transitoires.
- Les liens de RTS 1 à RTS 5 et Sen TV présentés par leurs lecteurs officiels sont temporaires/signés ; ils ne sont pas inclus comme URL M3U permanentes. Les autres flux non confirmés (dont iTV, Sunu Label TV, CNM TV, TeleMusik Sénégal, A2i Naija, One Nation TV et Chabiba TV) restent exclus de la playlist tant que le test échoue.
- Le test contrôle uniquement les manifestes, sans téléchargement de segments, sans garantie de lecture continue ni test depuis le Sénégal. Certaines chaînes émettent à temps partiel. L'EPG reste inchangé et ne couvre pas nécessairement les quatre nouvelles chaînes.

## Sources et attribution

- [Doubo Public Channel Directory](https://github.com/streamline-iptv/iptv-playlists) (CC BY 4.0 pour la sélection de liens et les données d'index). Adaptation : filtrage, classement et dédoublonnage. Licence : https://creativecommons.org/licenses/by/4.0/.
- [IPTV-org / Sénégal](https://github.com/iptv-org/iptv/blob/master/streams/sn.m3u) : catalogue public de flux sénégalais.
- Sources directes : [Africa 7](https://www.africa7radiotv.com/), [Amani TV](https://amanitv.media/), [A2i TV](https://www.a2itv.com/), [Islam Media TV](https://imediasn.com/) et [iTV (candidat non validé)](https://emedia.sn/regardez-itv-en-direct-partout-et-a-tout-moment/).
- [Free-TV/IPTV](https://github.com/Free-TV/IPTV) : répertoire de chaînes gratuites utilisé pour le recoupement de liens.
- [AdeelWajid/iptv_validated_list](https://github.com/AdeelWajid/iptv_validated_list) et [Nexonic IPTV](https://github.com/nexonic-technologies/nexonic-iptv) : sources de vérification complémentaires, uniquement pour la sélection revue ou les diffuseurs/chaînes gratuites retenus par le filtre.

Ce dépôt n'héberge aucun programme audiovisuel et ne donne accès à aucun abonnement payant. Les droits appartiennent aux diffuseurs. En cas de problème de droits ou de lien incorrect, ouvrir une issue pour demander son retrait.
