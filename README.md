# SeptOpus TV — V2

Playlist M3U de chaînes de télévision gratuites, conçue pour OpenTV et Televizo sur Google TV.

**URL principale (inchangée)** : https://raw.githubusercontent.com/AhmeZey7/Septopus-TV/main/SeptOpus_TV.m3u

**Guide XMLTV** : https://doubo.tv/epg/doubo.xml.gz (également indiqué dans les en-têtes x-tvg-url et url-tvg de la playlist).

## Classement

Les chaînes sénégalaises apparaissent en premier selon les catégories suivantes : Chaînes publiques, Généralistes, Information, Sports, Culture et divertissement, Religieuses, Régionales et communautaires, Langues nationales, Diaspora, Éducation et jeunesse, Web TV. Une catégorie vide n'apparaît pas dans un lecteur IPTV. Le Sénégal est suivi des réseaux sportifs, de l'Afrique par pays, puis des autres pays. Les statistiques sont dans `stats.json`.

## Mise à jour

Le générateur Node.js utilise les listes publiques mises à jour en amont, sans télécharger ni héberger de vidéo. Le module `scripts/senegal.mjs` examine les sources publiques et les candidats approuvés de `senegal_channel_tracker.json`, contrôle les manifestes HLS et leurs variantes, puis vérifie la progression de la séquence à deux instants espacés. Il retente une erreur transitoire, privilégie les sources directes, sélectionne un seul flux par chaîne, surveille les alternatives et exclut les accès protégés ou géorestreints. Une chaîne précédemment validée peut rester temporairement dans la liste après deux échecs transitoires au maximum, avec un statut intermittent, à condition qu'aucune restriction d'accès n'ait été détectée. Le workflow s'exécute chaque jour à 06:27 UTC et à la demande. Les catégories, statistiques, logos disponibles et identifiants TVG/EPG sont conservés; si une source importante échoue, la dernière édition est conservée.

Le guide EPG provient de Doubo et ne couvre que les chaînes pour lesquelles un guide public est disponible. Le contrôle effectué par les sources amont n'est pas un test depuis le Sénégal, et la disponibilité de chaque flux peut changer. Les chaînes payantes Canal+ et beIN Sports classiques ne sont pas proposées.

## Phase Sénégal — 26 chaînes prioritaires (25 décembre 2026)

- [Registre de recherche détaillé](senegal_channel_tracker.json) : 26 cibles (25 initiales + TFM) avec sources, restrictions, candidats admissibles, tests, statut et prochaine action. Les candidats non intégrés restent surveillés. Les ressources officielles examinées sont réinterrogées et les nouveaux liens non approuvés sont signalés pour examen, jamais intégrés automatiquement sans contrôle de leur origine.
- 13 manifestes distincts contrôlés lors de cette phase : les 10 flux de la playlist précédente ont tous présenté une progression. 2STV et iTV ont retourné HTTP 404; Sunu Label TV HTTP 503. Africa 7 est la seule des 26 cibles déjà intégrée (environ 3,8 %). Les RTS 1–5 et Sen TV délivrent des références temporaires; elles ne sont ni enregistrées ni contournées. Sunu Yeuf et Pulaagu sont notamment annoncées sur des bouquets officiels payants.
- 2 666 chaînes dans l'édition publiée, dont 10 sénégalaises, 132 sportives et 166 africaines. Aucun flux d'un autre pays modifié par cette phase. Les tests distants ne prouvent pas l'accessibilité au Sénégal, et ne garantissent pas la lecture ultérieure ou la disponibilité 24/7.
- Le guide XMLTV demeure identique; son étendue dépend du fournisseur EPG. Aucun programme n'est téléchargé, enregistré, hébergé ou rediffusé.

### Recherche renforcée : RTS, 2STV, TFM, Sen TV et Walf TV

Les cinq grands réseaux sont suivis en priorité, en incluant les cinq antennes RTS. Le moniteur surveille les pages du diffuseur 2STV (plusieurs domaines), le lecteur public iGFM (requête de consultation déclarée), les métadonnées publiques des directs Dailymotion officiels, ainsi que les lecteurs aCAN des sites Walfadjri et ActuNet. Aucune URL signée n'est réutilisée. Au dernier contrôle du 25 décembre, 2STV renvoie HTTP 404; le lecteur Walf dépend d'une signature; le lecteur historique Sen TV d'ActuNet renvoie HTTP 404; les directs TFM et RTS 1 sur Dailymotion sont publiés mais hors antenne au moment du contrôle. Aucun nouveau flux permanent n'est donc présenté comme validé.

[Accès officiels de secours et journal de recherche](sources/senegal-official-viewing.md). Ces liens web ne sont pas des entrées M3U.

## Sources et attribution

- [Doubo Public Channel Directory](https://github.com/streamline-iptv/iptv-playlists) (CC BY 4.0 pour la sélection de liens et les données d'index). Adaptation : filtrage, classement et dédoublonnage. Licence : https://creativecommons.org/licenses/by/4.0/.
- [IPTV-org / Sénégal](https://github.com/iptv-org/iptv/blob/master/streams/sn.m3u) : catalogue public de flux sénégalais.
- Sources directes : [Africa 7](https://www.africa7radiotv.com/), [Amani TV](https://amanitv.media/), [A2i TV](https://www.a2itv.com/), [Islam Media TV](https://imediasn.com/) et [iTV (candidat non validé)](https://emedia.sn/regardez-itv-en-direct-partout-et-a-tout-moment/).
- [Free-TV/IPTV](https://github.com/Free-TV/IPTV) : répertoire de chaînes gratuites utilisé pour le recoupement de liens.
- [AdeelWajid/iptv_validated_list](https://github.com/AdeelWajid/iptv_validated_list) et [Nexonic IPTV](https://github.com/nexonic-technologies/nexonic-iptv) : sources de vérification complémentaires, uniquement pour la sélection revue ou les diffuseurs/chaînes gratuites retenus par le filtre.

Ce dépôt n'héberge aucun programme audiovisuel et ne donne accès à aucun abonnement payant. Les droits appartiennent aux diffuseurs. En cas de problème de droits ou de lien incorrect, ouvrir une issue pour demander son retrait.
