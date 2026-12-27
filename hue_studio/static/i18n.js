'use strict';
// Spanish is the source language. Keep resource names and JSON values as bridge data.
const translations = Object.fromEntries([
  ['EL CONTROL DE TU HOGAR','YOUR HOME, IN CONTROL','VOTRE MAISON, SOUS CONTRÔLE'],
  ['ESPACIO DE TRABAJO','WORKSPACE','ESPACE DE TRAVAIL'],
  ['Hecho para tu red local','Made for your local network','Conçu pour votre réseau local'],
  ['Tus dispositivos. Tus datos.','Your devices. Your data.','Vos appareils. Vos données.'],
  ['Todo, en un mismo lugar.','Everything in one place.','Tout au même endroit.'],
  ['Mi hogar','My home','Ma maison'],
  ['Vista general','Overview','Vue d’ensemble'],
  ['Dispositivos','Devices','Appareils'],
  ['Habitaciones y zonas','Rooms and zones','Pièces et zones'],
  ['Escenas','Scenes','Scènes'],
  ['Relaciones','Relationships','Relations'],
  ['Copias de seguridad','Backups','Sauvegardes'],
  ['Explorador','Explorer','Explorateur'],
  ['Conectar bridge','Connect bridge','Connecter le pont'],
  ['Idioma','Language','Langue'],
  ['Hue Studio inicio','Hue Studio home','Accueil Hue Studio'],
  ['Modo exploración','Browse mode','Mode exploration'],
  ['Exploración','Browse mode','Exploration'],
  ['Conectado · Actualización manual','Connected · Manual refresh','Connecté · Actualisation manuelle'],
  ['Datos de la exportación · Solo lectura','Exported data · Read only','Données exportées · Lecture seule'],
  ['Hue Studio · Espacio local de Philips Hue','Hue Studio · Local Philips Hue workspace','Hue Studio · Espace Philips Hue local'],
  ['Cargando tu hogar…','Loading your home…','Chargement de votre maison…'],
  ['Procesando…','Processing…','Traitement en cours…'],
  ['TU HOGAR, CONECTADO','YOUR CONNECTED HOME','VOTRE MAISON CONNECTÉE'],
  ['Un hogar. Todo bajo control.','One home. Everything under control.','Une maison. Tout sous contrôle.'],
  ['Tu iluminación, tus espacios y la tranquilidad de tener una copia.','Your lighting, your spaces, and peace of mind with a backup.','Vos lumières, vos espaces et la tranquillité d’une sauvegarde.'],
  ['↻ Actualizar','↻ Refresh','↻ Actualiser'],
  ['＋ Crear copia','＋ Create backup','＋ Créer une sauvegarde'],
  ['BRIDGE CONECTADO','BRIDGE CONNECTED','PONT CONNECTÉ'],
  ['TU ESPACIO HUE','YOUR HUE SPACE','VOTRE ESPACE HUE'],
  ['Ajusta el ambiente, organiza tus dispositivos y cuida la configuración de tu hogar.','Set the mood, organize your devices, and protect your home configuration.','Réglez l’ambiance, organisez vos appareils et protégez la configuration de votre maison.'],
  ['Explora tu configuración guardada. Conecta tu bridge cuando quieras tomar el control.','Explore your saved setup. Connect your bridge when you want to take control.','Explorez votre configuration enregistrée. Connectez votre pont pour prendre le contrôle.'],
  ['Explorar dispositivos →','Explore devices →','Explorer les appareils →'],
  ['Conectar mi bridge →','Connect my bridge →','Connecter mon pont →'],
  ['Luces en tu hogar','Lights in your home','Lumières chez vous'],
  ['Habitaciones','Rooms','Pièces'],
  ['Escenas guardadas','Saved scenes','Scènes enregistrées'],
  ['Sensores y accesorios','Sensors and accessories','Capteurs et accessoires'],
  ['Tus espacios','Your spaces','Vos espaces'],
  ['Un ambiente para cada rincón.','A mood for every corner.','Une ambiance pour chaque recoin.'],
  ['Ver todos los espacios →','See all spaces →','Voir tous les espaces →'],
  ['Crea tu primera habitación al conectar un bridge.','Connect a bridge to create your first room.','Connectez un pont pour créer votre première pièce.'],
  ['Así está tu hogar','Home status','État de votre maison'],
  ['En directo','Live','En direct'],
  ['Datos guardados','Saved data','Données enregistrées'],
  ['Según la última lectura del bridge','From the latest bridge reading','Selon la dernière lecture du pont'],
  ['Espacios que trabajan juntos','Spaces working together','Des espaces qui fonctionnent ensemble'],
  ['UN POCO DE TRANQUILIDAD','PEACE OF MIND','POUR VOTRE TRANQUILLITÉ'],
  ['Tu hogar, a buen recaudo.','Your home, safely backed up.','Votre maison, bien sauvegardée.'],
  ['Guarda la configuración de tu bridge y revisa los cambios antes de restaurarla.','Save your bridge configuration and review changes before restoring.','Enregistrez la configuration du pont et vérifiez les modifications avant la restauration.'],
  ['Ir a copias de seguridad →','Go to backups →','Voir les sauvegardes →'],
  ['Las copias se guardan en este ordenador. Puedes descargarlas y llevarlas contigo.','Backups are stored on this computer. You can download and take them with you.','Les sauvegardes sont stockées sur cet ordinateur. Vous pouvez les télécharger et les emporter.'],
  ['Modo exploración: puedes consultar tus datos sin enviar cambios a los dispositivos.','Browse mode: view your data without changing your devices.','Mode exploration : consultez vos données sans modifier vos appareils.'],
  ['Tus dispositivos','Your devices','Vos appareils'],
  ['Cada luz y cada accesorio, en su lugar.','Every light and accessory in its place.','Chaque lumière et accessoire à sa place.'],
  ['Luces','Lights','Lumières'],
  ['Encendidas','On','Allumées'],
  ['Sin conexión','Offline','Hors ligne'],
  ['Accesorios','Accessories','Accessoires'],
  ['Disponible','Available','Disponible'],
  ['En la copia','In backup','Dans la sauvegarde'],
  ['Abrir ↗','Open ↗','Ouvrir ↗'],
  ['Ajustes ↗','Settings ↗','Réglages ↗'],
  ['Detalles ↗','Details ↗','Détails ↗'],
  ['Sin habitación','No room','Sans pièce'],
  ['Habitación','Room','Pièce'],
  ['Zona','Zone','Zone'],
  ['Luz','Light','Lumière'],
  ['Sensor','Sensor','Capteur'],
  ['Escena','Scene','Scène'],
  ['Grupo','Group','Groupe'],
  ['Room','Room','Pièce'],
  ['LightGroup','Light group','Groupe de lumières'],
  ['GroupScene','Group scene','Scène de groupe'],
  ['Hay luces encendidas','Some lights are on','Certaines lumières sont allumées'],
  ['Luces apagadas','Lights off','Lumières éteintes'],
  ['No hay dispositivos con este filtro.','No devices match this filter.','Aucun appareil ne correspond à ce filtre.'],
  ['Un espacio para cada momento','A space for every moment','Un espace pour chaque instant'],
  ['Organiza habitaciones y combina luces en zonas.','Organize rooms and combine lights into zones.','Organisez les pièces et regroupez les lumières en zones.'],
  ['＋ Nuevo espacio','＋ New space','＋ Nouvel espace'],
  ['Todos','All','Tous'],
  ['Zonas','Zones','Zones'],
  ['Grupos','Groups','Groupes'],
  ['No hay espacios con este filtro.','No spaces match this filter.','Aucun espace ne correspond à ce filtre.'],
  ['El ambiente perfecto','The perfect mood','L’ambiance parfaite'],
  ['Escenas guardadas en tu bridge.','Scenes saved on your bridge.','Scènes enregistrées sur votre pont.'],
  ['＋ Guardar ambiente actual','＋ Save current mood','＋ Enregistrer l’ambiance actuelle'],
  ['Escena de luces','Light scene','Scène lumineuse'],
  ['▷ Activar','▷ Activate','▷ Activer'],
  ['No hay escenas con este filtro.','No scenes match this filter.','Aucune scène ne correspond à ce filtre.'],
  ['RELACIONES ACTUALES','CURRENT RELATIONSHIPS','RELATIONS ACTUELLES'],
  ['Espacios','Spaces','Espaces'],
  ['Sensores','Sensors','Capteurs'],
  ['Luces del espacio','Lights in this space','Lumières de cet espace'],
  ['Sensores asociados','Associated sensors','Capteurs associés'],
  ['Escenas relacionadas','Related scenes','Scènes associées'],
  ['Habitaciones, zonas y grupos','Rooms, zones and groups','Pièces, zones et groupes'],
  ['Escenas que usan esta luz','Scenes using this light','Scènes utilisant cette lumière'],
  ['Todos los recursos','All resources','Toutes les ressources'],
  ['Ver propiedades ↗','View properties ↗','Voir les propriétés ↗'],
  ['Sin relaciones de este tipo.','No relationships of this type.','Aucune relation de ce type.'],
  ['Selecciona un elemento','Select an item','Sélectionnez un élément'],
  ['Pulsa el bridge, una habitación, una zona o una luz. Verás sus conexiones actuales y podrás abrir cada recurso.','Select the bridge, a room, zone or light to see its current connections and open each resource.','Sélectionnez le pont, une pièce, une zone ou une lumière pour voir ses connexions actuelles et ouvrir chaque ressource.'],
  ['BRIDGE','BRIDGE','PONT'],
  ['HABITACIONES Y ZONAS','ROOMS AND ZONES','PIÈCES ET ZONES'],
  ['LUCES','LIGHTS','LUMIÈRES'],
  ['Todo está conectado','Everything is connected','Tout est connecté'],
  ['Pulsa un elemento para destacar sus conexiones y ver todas sus relaciones actuales.','Select an item to highlight its connections and see its current relationships.','Sélectionnez un élément pour mettre en évidence ses connexions et voir ses relations actuelles.'],
  ['Explorador de recursos','Resource explorer','Explorateur de ressources'],
  ['Consulta todas las propiedades y edita los campos compatibles del bridge.','Inspect all properties and edit supported bridge fields.','Consultez toutes les propriétés et modifiez les champs pris en charge par le pont.'],
  ['Horarios','Schedules','Horaires'],
  ['Reglas','Rules','Règles'],
  ['Enlaces','Links','Liens'],
  ['RECURSO','RESOURCE','RESSOURCE'],
  ['TIPO','TYPE','TYPE'],
  ['Inspeccionar ↗','Inspect ↗','Inspecter ↗'],
  ['No hay recursos de este tipo.','No resources of this type.','Aucune ressource de ce type.'],
  ['Tu configuración, a salvo','Your configuration, safe','Votre configuration en sécurité'],
  ['Copias locales, portables y con restauración revisable.','Local, portable backups with reviewable restores.','Sauvegardes locales et portables, avec restauration vérifiable.'],
  ['↑ Importar JSON','↑ Import JSON','↑ Importer JSON'],
  ['＋ Crear copia completa','＋ Create full backup','＋ Créer une sauvegarde complète'],
  ['Una copia nueva incluye los estados de cada escena. Al restaurar se recuperan luces emparejadas, grupos compatibles y escenas; las automatizaciones, integraciones y emparejamientos requieren revisión manual. Las escenas se crean como copias nuevas.','A new backup includes each scene’s light states. Restore covers paired lights, compatible groups and scenes; automations, integrations and pairing need manual review. Scenes are created as new copies.','Une nouvelle sauvegarde inclut les états lumineux de chaque scène. La restauration couvre les lumières associées, les groupes compatibles et les scènes ; automatismes, intégrations et associations exigent une vérification manuelle. Les scènes sont créées comme de nouvelles copies.'],
  ['Cargando copias…','Loading backups…','Chargement des sauvegardes…'],
  ['COPIA','BACKUP','SAUVEGARDE'],
  ['FECHA','DATE','DATE'],
  ['TAMAÑO','SIZE','TAILLE'],
  ['ACCIONES','ACTIONS','ACTIONS'],
  ['↓ Descargar','↓ Download','↓ Télécharger'],
  ['Revisar restauración','Review restore','Vérifier la restauration'],
  ['Todavía no hay copias. Crea una desde el bridge o importa tu hue-export.json.','No backups yet. Create one from the bridge or import your hue-export.json.','Aucune sauvegarde. Créez-en une depuis le pont ou importez votre hue-export.json.'],
  ['Conecta tu Hue Bridge','Connect your Hue Bridge','Connectez votre pont Hue'],
  ['En la misma red que tu ordenador. Puedes cambiar entre bridges guardados.','On the same network as your computer. You can switch between saved bridges.','Sur le même réseau que votre ordinateur. Vous pouvez changer de pont enregistré.'],
  ['Bridges guardados','Saved bridges','Ponts enregistrés'],
  ['Bridge del proyecto','Project bridge','Pont du projet'],
  ['manual','manual','manuel'],
  ['importado','imported','importé'],
  ['antes de restaurar','before restore','avant restauration'],
  ['antes de eliminar','before deletion','avant suppression'],
  ['Nuevo bridge…','New bridge…','Nouveau pont…'],
  ['Dirección IP local','Local IP address','Adresse IP locale'],
  ['⌕ Descubrir bridges','⌕ Discover bridges','⌕ Rechercher des ponts'],
  ['Clave de aplicación (opcional si ya está guardada)','Application key (optional if saved)','Clé d’application (facultative si enregistrée)'],
  ['O vincula con el botón físico','Or pair with the physical button','Ou associez avec le bouton physique'],
  ['Bridge antiguo: conectar por HTTP','Older bridge: use HTTP','Ancien pont : utiliser HTTP'],
  ['La conexión HTTPS local acepta el certificado del bridge. Las claves se guardan solo en este ordenador.','Local HTTPS accepts the bridge certificate. Keys are stored only on this computer.','Le HTTPS local accepte le certificat du pont. Les clés sont stockées uniquement sur cet ordinateur.'],
  ['Primera conexión: pulsa el botón redondo del bridge y después «Vincular». No necesitas tu cuenta de Philips.','First connection: press the round button on the bridge, then “Pair”. You do not need a Philips account.','Première connexion : appuyez sur le bouton rond du pont, puis sur « Associer ». Aucun compte Philips n’est nécessaire.'],
  ['Desconectar','Disconnect','Déconnecter'],
  ['Conectar','Connect','Connecter'],
  ['Vincular','Pair','Associer'],
  ['Modelo','Model','Modèle'],
  ['Fabricante','Manufacturer','Fabricant'],
  ['Identificador físico','Physical identifier','Identifiant physique'],
  ['Versión','Version','Version'],
  ['Nombre','Name','Nom'],
  ['Guardar','Save','Enregistrer'],
  ['Propiedades','Properties','Propriétés'],
  ['Todas las propiedades · JSON','All properties · JSON','Toutes les propriétés · JSON'],
  ['Editar espacio','Edit space','Modifier l’espace'],
  ['Editor avanzado','Advanced editor','Éditeur avancé'],
  ['Sustituir dispositivo…','Replace device…','Remplacer l’appareil…'],
  ['Sustituir dispositivo','Replace device','Remplacer l’appareil'],
  ['El nuevo dispositivo debe estar emparejado con este bridge. Se comprobarán escenas, espacios y automatizaciones antes de permitir el cambio.','The new device must be paired with this bridge. Scenes, spaces, and automations will be checked before the change is allowed.','Le nouvel appareil doit être associé à ce pont. Les scènes, espaces et automatisations seront vérifiés avant le remplacement.'],
  ['El dispositivo anterior se conserva si alguna comprobación falla.','The old device is kept if any check fails.','L’ancien appareil est conservé si une vérification échoue.'],
  ['Dispositivo nuevo','New device','Nouvel appareil'],
  ['No hay otro dispositivo del mismo tipo en este bridge.','There is no other device of this type on this bridge.','Aucun autre appareil de ce type n’est présent sur ce pont.'],
  ['Comprobar referencias','Check references','Vérifier les références'],
  ['Vista previa de sustitución','Replacement preview','Aperçu du remplacement'],
  ['cambios propuestos; la luz o sensor anterior se retirará al final, después de verificar las referencias.','proposed changes; the old light or sensor will be removed last, after references are verified.','modifications proposées ; l’ancienne lumière ou l’ancien capteur sera supprimé en dernier, après vérification des références.'],
  ['No se puede continuar todavía.','Cannot continue yet.','Impossible de continuer pour le moment.'],
  ['La comprobación no encontró incompatibilidades en los recursos que expone la API v1 de este bridge. Se guardará una copia antes de aplicar.','The check found no incompatibilities in the resources exposed by this bridge’s v1 API. A backup will be saved before applying.','La vérification n’a trouvé aucune incompatibilité dans les ressources exposées par l’API v1 de ce pont. Une sauvegarde sera créée avant l’application.'],
  ['Continuar con sustitución','Continue replacement','Continuer le remplacement'],
  ['Sustituyendo dispositivo…','Replacing device…','Remplacement de l’appareil…'],
  ['Sustitución completada','Replacement complete','Remplacement terminé'],
  ['Sustitución detenida','Replacement stopped','Remplacement interrompu'],
  ['Se actualizaron las referencias y el bridge confirmó la retirada del dispositivo anterior.','References were updated and the bridge confirmed removal of the old device.','Les références ont été mises à jour et le pont a confirmé la suppression de l’ancien appareil.'],
  ['El proceso se detuvo. El dispositivo anterior se conserva cuando el bridge no confirmó su retirada.','The process stopped. The old device is kept when the bridge did not confirm its removal.','Le processus s’est arrêté. L’ancien appareil est conservé si le pont n’a pas confirmé sa suppression.'],
  ['Operaciones completadas','Completed operations','Opérations terminées'],
  ['Se sustituirá','Will replace','Remplacement de'],
  ['El dispositivo anterior se conserva si alguna comprobación falla.','The old device is kept if any check fails.','L’ancien appareil est conservé si une vérification échoue.'],
  ['Origen:','Source:','Source :'],
  ['Destino:','Target:','Cible :'],
  ['No se encontraron referencias adicionales que actualizar.','No additional references need updating.','Aucune autre référence à mettre à jour.'],
  ['Descargar copia previa','Download pre-change backup','Télécharger la sauvegarde préalable'],
  ['Comprobando referencias…','Checking references…','Vérification des références…'],
  ['Conecta un bridge para realizar cambios. La exploración es de solo lectura.','Connect a bridge to make changes. Browse mode is read only.','Connectez un pont pour effectuer des modifications. Le mode exploration est en lecture seule.'],
  ['Eliminar','Delete','Supprimer'],
  ['Identificar ↯','Identify ↯','Identifier ↯'],
  ['Apagar','Turn off','Éteindre'],
  ['Encender','Turn on','Allumer'],
  ['Temperatura · fría / cálida','Temperature · cool / warm','Température · froide / chaude'],
  ['Temperatura de color','Color temperature','Température de couleur'],
  ['Color de la luz','Light color','Couleur de la lumière'],
  ['Color','Color','Couleur'],
  ['Nuevo espacio','New space','Nouvel espace'],
  ['Tipo','Type','Type'],
  ['Luces del espacio','Lights in this space','Lumières de cet espace'],
  ['Una luz solo puede pertenecer a una habitación. Moverla puede cambiar su habitación anterior. Las zonas permiten combinar espacios.','A light can belong to only one room. Moving it may change its previous room. Zones can span spaces.','Une lumière ne peut appartenir qu’à une pièce. La déplacer peut modifier sa pièce précédente. Les zones peuvent regrouper plusieurs espaces.'],
  ['Cancelar','Cancel','Annuler'],
  ['Guardar espacio','Save space','Enregistrer l’espace'],
  ['Sección','Section','Section'],
  ['Propiedades del recurso','Resource properties','Propriétés de la ressource'],
  ['JSON a enviar','JSON to send','JSON à envoyer'],
  ['Enviar cambios','Send changes','Envoyer les modifications'],
  ['Envia solo propiedades editables. El bridge valida los campos; puede aceptar algunos y rechazar otros.','Send only editable properties. The bridge validates fields and may accept some while rejecting others.','Envoyez uniquement des propriétés modifiables. Le pont valide les champs et peut en accepter certains et en refuser d’autres.'],
  ['Eliminar recurso','Delete resource','Supprimer la ressource'],
  ['Crear copia y eliminar','Back up and delete','Sauvegarder et supprimer'],
  ['Guardar el ambiente actual','Save current mood','Enregistrer l’ambiance actuelle'],
  ['Se capturará el estado actual de las luces de un espacio.','The current light states of a space will be captured.','Les états actuels des lumières d’un espace seront enregistrés.'],
  ['Una tarde tranquila','A peaceful afternoon','Un après-midi paisible'],
  ['Espacio','Space','Espace'],
  ['Guardar escena','Save scene','Enregistrer la scène'],
  ['Revisar restauración','Review restore','Vérifier la restauration'],
  ['Mismo bridge','Same bridge','Même pont'],
  ['Bridge diferente · coincidencia por identificador físico','Different bridge · matched by physical identifier','Pont différent · correspondance par identifiant physique'],
  ['Cambios que se enviarán al bridge','Changes to send to the bridge','Modifications à envoyer au pont'],
  ['recursos omitidos.','resources skipped.','ressources ignorées.'],
  ['Crear copia previa y restaurar','Back up and restore','Sauvegarder puis restaurer'],
  ['Restauración interrumpida','Restore interrupted','Restauration interrompue'],
  ['Restauración finalizada','Restore complete','Restauration terminée'],
  ['Cerrar','Close','Fermer'],
  ['Conectando con tu bridge…','Connecting to your bridge…','Connexion à votre pont…'],
  ['Creando copia completa y procesando… Puede tardar un minuto.','Creating a full backup and processing… This may take a minute.','Création d’une sauvegarde complète et traitement… Cela peut prendre une minute.'],
  ['Importando copia…','Importing backup…','Importation de la sauvegarde…'],
  ['Ajustando iluminación…','Adjusting lighting…','Réglage de l’éclairage…'],
  ['Bridge conectado.','Bridge connected.','Pont connecté.'],
  ['Estado actualizado.','Status refreshed.','État actualisé.'],
  ['Copia completa guardada.','Full backup saved.','Sauvegarde complète enregistrée.'],
  ['Cambios guardados en el bridge.','Changes saved on the bridge.','Modifications enregistrées sur le pont.'],
  ['Copia importada. Revisa la restauración antes de aplicarla.','Backup imported. Review the restore before applying it.','Sauvegarde importée. Vérifiez la restauration avant de l’appliquer.'],
  ['No se encontraron bridges. Introduce la IP manualmente.','No bridges found. Enter the IP address manually.','Aucun pont trouvé. Saisissez l’adresse IP manuellement.'],
  ['El nombre no puede estar vacío.','The name cannot be empty.','Le nom ne peut pas être vide.'],
  ['Escribe un nombre para el espacio.','Enter a name for the space.','Saisissez un nom pour l’espace.'],
  ['Selecciona un espacio y escribe un nombre.','Select a space and enter a name.','Sélectionnez un espace et saisissez un nom.'],
  ['El archivo es demasiado grande.','The file is too large.','Le fichier est trop volumineux.'],
  ['No se pudo iniciar Hue Studio. Recarga la página.','Hue Studio could not start. Reload the page.','Hue Studio n’a pas pu démarrer. Rechargez la page.'],
  ['No se pudo completar la operación.','The operation could not be completed.','L’opération n’a pas pu être effectuée.'],
  ['No se pudo completar la operación. Actualiza el estado antes de reintentarlo.','The operation could not be completed. Refresh the status before trying again.','L’opération n’a pas pu être effectuée. Actualisez l’état avant de réessayer.'],
  ['Se eliminará','This will delete','Ceci supprimera'],
  ['del bridge. Se creará una copia completa antes de eliminarlo.','from the bridge. A full backup will be created first.','du pont. Une sauvegarde complète sera créée avant la suppression.'],
  ['Puede haber cambios parciales. Revisa el estado antes de volver a restaurar.','Partial changes may remain. Check the status before restoring again.','Des modifications partielles peuvent subsister. Vérifiez l’état avant de restaurer à nouveau.'],
  ['Conecta un bridge para realizar cambios. La exploración es de solo lectura.','Connect a bridge to make changes. Browse mode is read only.','Connectez un pont pour effectuer des modifications. Le mode exploration est en lecture seule.'],
  ['Vincula el bridge con el botón físico o introduce una clave de aplicación.','Pair the bridge using its physical button or enter an application key.','Associez le pont avec son bouton physique ou saisissez une clé d’application.'],
  ['Introduce la dirección IP local del bridge, sin http ni puerto.','Enter the bridge’s local IP address without http or port.','Saisissez l’adresse IP locale du pont sans http ni port.'],
  ['Solo se admiten direcciones IP de una red privada local.','Only private local network IP addresses are allowed.','Seules les adresses IP d’un réseau local privé sont autorisées.'],
  ['El bridge no devolvió una credencial válida.','The bridge did not return a valid credential.','Le pont n’a pas renvoyé d’identifiant valide.'],
  ['La configuración destino ha cambiado. Revisa una nueva vista previa.','The destination configuration changed. Review a new preview.','La configuration cible a changé. Vérifiez un nouvel aperçu.'],
  ['El destino cambió mientras se creaba la copia previa. Genera otra vista previa.','The destination changed while creating the pre-restore backup. Create a new preview.','La cible a changé pendant la création de la sauvegarde préalable. Créez un nouvel aperçu.'],
  ['No se pudo cargar el recurso. Para descubrir el bridge necesitas Internet; también puedes introducir su IP.','The resource could not be loaded. Bridge discovery needs Internet; you can also enter its IP address.','La ressource n’a pas pu être chargée. La découverte nécessite Internet ; vous pouvez aussi saisir l’adresse IP du pont.'],
  ['Nombre de copia inválido.','Invalid backup name.','Nom de sauvegarde invalide.'],
  ['Recurso inválido.','Invalid resource.','Ressource invalide.'],
  ['Operación no admitida.','Operation not supported.','Opération non prise en charge.'],
  ['El recurso ya no existe; actualiza la vista.','This resource no longer exists; refresh the view.','Cette ressource n’existe plus ; actualisez la vue.'],
  ['Propiedad no editable.','This property cannot be edited.','Cette propriété ne peut pas être modifiée.'],
  ['Empareja los dispositivos físicos con la aplicación Hue.','Pair physical devices with the Hue app.','Associez les appareils physiques avec l’application Hue.'],
  ['La eliminación física de dispositivos no está habilitada.','Deleting physical devices is not enabled.','La suppression des appareils physiques n’est pas activée.'],
  ['Edita el nombre aquí; el estado y la configuración tienen su propio editor.','Edit the name here; status and configuration have separate editors.','Modifiez le nom ici ; l’état et la configuration ont leurs propres éditeurs.'],
  ['Operación desconocida.','Unknown operation.','Opération inconnue.'],
  ['El archivo debe tener menos de 20 MB.','The file must be smaller than 20 MB.','Le fichier doit faire moins de 20 Mo.'],
  ['Solicitud inválida.','Invalid request.','Requête invalide.'],
  ['Sesión inválida. Recarga la página.','Invalid session. Reload the page.','Session invalide. Rechargez la page.'],
  ['Host no permitido.','Host not allowed.','Hôte non autorisé.'],
  ['No encontrado.','Not found.','Introuvable.'],
  ['Pulsa el botón físico del bridge y vuelve a vincular en los próximos 30 segundos.','Press the physical bridge button and try pairing again within 30 seconds.','Appuyez sur le bouton physique du pont et réessayez l’association dans les 30 secondes.'],
  ['No se pudo comunicar con el bridge. Comprueba IP, red, protocolo y autorización.','Could not reach the bridge. Check the IP, network, protocol and authorization.','Impossible de joindre le pont. Vérifiez l’adresse IP, le réseau, le protocole et l’autorisation.'],
  ['La vista previa ha caducado. Genera una nueva.','The preview expired. Create a new one.','L’aperçu a expiré. Créez-en un nouveau.'],
  ['La configuración destino ha cambiado. Revisa una nueva vista previa.','The destination configuration changed. Review a new preview.','La configuration cible a changé. Vérifiez un nouvel aperçu.'],
  ['Hay otra operación en curso. Espera a que termine.','Another operation is in progress. Wait for it to finish.','Une autre opération est en cours. Attendez qu’elle se termine.'],
  ['Sin coincidencia física única. Empareja el dispositivo en el bridge destino.','No unique physical match. Pair the device with the target bridge.','Aucune correspondance physique unique. Associez l’appareil au pont cible.'],
  ['Hay luces sin correspondencia o sensores asociados; no se restaura parcialmente.','Some lights have no match or sensors are associated; partial restore is skipped.','Certaines lumières ne correspondent pas ou des capteurs sont associés ; la restauration partielle est ignorée.'],
  ['Faltan estados de luz o dispositivos. Crea una copia completa desde la aplicación.','Light states or devices are missing. Create a full backup from the app.','États lumineux ou appareils manquants. Créez une sauvegarde complète depuis l’application.'],
  ['Grupo especial/Entertainment: configuración manual necesaria.','Special/Entertainment group: manual setup required.','Groupe spécial/Entertainment : configuration manuelle nécessaire.'],
  ['Nombre duplicado en destino: coincidencia ambigua.','Duplicate name on target: ambiguous match.','Nom en double sur la cible : correspondance ambiguë.'],
  ['No se puede resolver el grupo de la escena.','The scene’s group could not be resolved.','Impossible d’identifier le groupe de la scène.'],
  ['Incluido en la copia; requiere revisar referencias y credenciales manualmente.','Included in the backup; references and credentials need manual review.','Inclus dans la sauvegarde ; les références et identifiants doivent être vérifiés manuellement.'],
  ['Se necesita un backup Hue Studio o una exportación completa de la API v1.','A Hue Studio backup or complete v1 API export is required.','Une sauvegarde Hue Studio ou une exportation complète de l’API v1 est nécessaire.'],
  ['Exportación inválida: faltan lights y config de la API v1.','Invalid export: v1 API lights and config are missing.','Exportation invalide : lights et config de l’API v1 sont manquants.'],
  ['Sin coincidencia física única. Empareja el dispositivo en el bridge destino.','No unique physical match. Pair the device with the target bridge.','Aucune correspondance physique unique. Associez l’appareil au pont cible.'],
  ['No elimina recursos existentes. Las escenas se crean como copias nuevas.','Existing resources are kept. Scenes are created as new copies.','Les ressources existantes sont conservées. Les scènes sont créées comme de nouvelles copies.'],
  ['Restaura nombres, estados de luces, ajustes básicos de sensores y grupos compatibles.','Restores names, light states, basic sensor settings and compatible groups.','Restaure les noms, les états des lumières, les réglages de base des capteurs et les groupes compatibles.'],
  ['No restaura emparejamientos Zigbee, usuarios, red, integraciones ni automatizaciones.','Does not restore Zigbee pairing, users, network, integrations or automations.','Ne restaure pas les associations Zigbee, les utilisateurs, le réseau, les intégrations ni les automatismes.'],
  ['La API no es transaccional: un error detiene el proceso; puede haber cambios parciales.','The API is not transactional: an error stops the process; partial changes may remain.','L’API n’est pas transactionnelle : une erreur arrête le processus ; des modifications partielles peuvent subsister.'],
  ['Bridge','Bridge','Pont'],
  ['Tu Bridge','Your Bridge','Votre pont'],
  ['Identidad, conexión y capacidades que informa el puente.','Identity, connection and capabilities reported by the bridge.','Identité, connexion et capacités signalées par le pont.'],
  ['Características','Characteristics','Caractéristiques'],
  ['Datos leídos del Bridge. Las credenciales de aplicación no se muestran.','Data read from the Bridge. Application credentials are not shown.','Données lues sur le pont. Les identifiants de l’application ne sont pas affichés.'],
  ['Modelo','Model','Modèle'],
  ['Identificador Bridge','Bridge identifier','Identifiant du pont'],
  ['Dirección local','Local address','Adresse locale'],
  ['Firmware','Firmware','Micrologiciel'],
  ['Canal Zigbee','Zigbee channel','Canal Zigbee'],
  ['Transporte','Transport','Transport'],
  ['API v2','API v2','API v2'],
  ['API v2 detectada','API v2 detected','API v2 détectée'],
  ['API v2 requiere HTTPS','API v2 requires HTTPS','L’API v2 nécessite HTTPS'],
  ['API v2 no confirmada','API v2 not confirmed','API v2 non confirmée'],
  ['La detección de API v2 consulta únicamente su endpoint de información. Hue Studio sigue usando la API v1 para las operaciones actuales.','API v2 detection only queries its information endpoint. Hue Studio continues to use API v1 for current operations.','La détection de l’API v2 interroge uniquement son endpoint d’information. Hue Studio continue d’utiliser l’API v1 pour les opérations actuelles.'],
  ['Recursos del hogar','Home resources','Ressources de la maison'],
  ['Conteo de recursos de la última lectura disponible.','Resource counts from the latest available reading.','Nombre de ressources de la dernière lecture disponible.'],
  ['Sensores y accesorios','Sensors and accessories','Capteurs et accessoires'],
  ['Bridges guardados','Saved Bridges','Ponts enregistrés'],
  ['Puedes cambiar de puente; las claves permanecen en este ordenador.','You can switch bridges; keys stay on this computer.','Vous pouvez changer de pont ; les clés restent sur cet ordinateur.'],
  ['Todavía no hay Bridges guardados. Conecta uno para añadirlo aquí.','There are no saved Bridges yet. Connect one to add it here.','Aucun pont enregistré. Connectez-en un pour l’ajouter ici.'],
  ['Conectado','Connected','Connecté'],
  ['Desconectado','Disconnected','Déconnecté'],
  ['PUENTE ACTIVO','ACTIVE BRIDGE','PONT ACTIF'],
  ['SIN CONEXIÓN','DISCONNECTED','DÉCONNECTÉ'],
  ['Modelo no informado','Model not reported','Modèle non renseigné'],
  ['Bridge Philips Hue','Philips Hue Bridge','Pont Philips Hue'],
  ['Hue Bridge (1.ª generación)','Hue Bridge (1st generation)','Hue Bridge (1re génération)'],
  ['Hue Bridge (2.ª generación)','Hue Bridge (2nd generation)','Hue Bridge (2e génération)'],
  ['Hue Bridge Pro','Hue Bridge Pro','Hue Bridge Pro'],
  ['No informado','Not reported','Non renseigné'],
  ['No conectado','Not connected','Non connecté'],
  ['Conectado a esta red local.','Connected to this local network.','Connecté à ce réseau local.'],
  ['Vista basada en los datos disponibles; conecta un Bridge para consultar su estado actual.','Showing the available data; connect a Bridge to read its current status.','Affichage des données disponibles ; connectez un pont pour consulter son état actuel.'],
  ['Conectar ahora','Connect now','Connecter maintenant'],
  ['Administrar conexión','Manage connection','Gérer la connexion'],
  ['Activo','Active','Actif'],
  ['Cambiar Bridge','Switch Bridge','Changer de pont'],
  ['Conectar Bridge','Connect Bridge','Connecter un pont'],
  ['Administrar Bridge','Manage Bridge','Gérer le pont'],
  ['No hay Bridges guardados','No saved Bridges','Aucun pont enregistré'],
  ['⌕ Buscar dispositivos nuevos','⌕ Find new devices','⌕ Rechercher de nouveaux appareils'],
  ['La búsqueda inicia el emparejamiento de luces y sensores compatibles en el Bridge. Puede tardar unos 40 segundos; mantén el dispositivo encendido y cerca del Bridge.','The search starts pairing compatible lights and sensors with the Bridge. It can take about 40 seconds; keep the device powered on and near the Bridge.','La recherche lance l’association des lumières et capteurs compatibles au pont. Elle peut prendre environ 40 secondes ; gardez l’appareil allumé près du pont.'],
  ['Buscando dispositivos nuevos…','Searching for new devices…','Recherche de nouveaux appareils…'],
  ['Buscando dispositivos nuevos','Searching for new devices','Recherche de nouveaux appareils'],
  ['El Bridge está buscando luces y sensores compatibles. La búsqueda suele tardar unos 40 segundos.','The Bridge is searching for compatible lights and sensors. The search usually takes about 40 seconds.','Le pont recherche les lumières et capteurs compatibles. La recherche prend généralement environ 40 secondes.'],
  ['Iniciando búsqueda…','Starting search…','Démarrage de la recherche…'],
  ['Búsqueda en curso…','Search in progress…','Recherche en cours…'],
  ['El Bridge añadirá los dispositivos que encuentre. No se modifican escenas ni automatizaciones.','The Bridge will add any devices it finds. Scenes and automations are not changed.','Le pont ajoutera les appareils trouvés. Les scènes et automatismes ne seront pas modifiés.'],
  ['Búsqueda todavía en curso','Search still in progress','Recherche toujours en cours'],
  ['El Bridge no ha terminado la búsqueda. Puedes cerrar esta ventana y volver a pulsar «Buscar dispositivos nuevos» para consultar el mismo proceso.','The Bridge has not finished searching. Close this window and press “Find new devices” again to check the same search.','Le pont n’a pas terminé la recherche. Fermez cette fenêtre puis appuyez à nouveau sur « Rechercher de nouveaux appareils » pour consulter la même recherche.'],
  ['Búsqueda interrumpida','Search interrupted','Recherche interrompue'],
  ['Búsqueda finalizada','Search complete','Recherche terminée'],
  ['El Bridge ha añadido','The Bridge added','Le pont a ajouté'],
  ['dispositivo','device','appareil'],
  ['dispositivos','devices','appareils'],
  ['nuevo','new','nouvel'],
  ['nuevos','new','nouveaux'],
  ['Ya aparecen en la lista.','They now appear in the list.','Ils apparaissent maintenant dans la liste.'],
  ['No se han encontrado dispositivos nuevos. Comprueba que estén encendidos, cerca del Bridge y listos para emparejarse.','No new devices were found. Check that they are powered on, near the Bridge and ready to pair.','Aucun nouvel appareil trouvé. Vérifiez qu’ils sont allumés, près du pont et prêts à être associés.'],
  ['Los dispositivos se han añadido al Bridge. La asignación a habitaciones y su inclusión en escenas existentes se configura aparte.','The devices have been added to the Bridge. Room assignment and inclusion in existing scenes are configured separately.','Les appareils ont été ajoutés au pont. Leur affectation aux pièces et aux scènes existantes se configure séparément.'],
  ['Luz','Light','Lumière'],
  ['Sensor','Sensor','Capteur'],
  ['No se modifican escenas ni automatizaciones.','Scenes and automations are not changed.','Les scènes et automatismes ne sont pas modifiés.'],
  ['dispositivo nuevo añadido por el Bridge.','new device added by the Bridge.','nouvel appareil ajouté par le pont.'],
  ['dispositivos nuevos añadidos por el Bridge.','new devices added by the Bridge.','nouveaux appareils ajoutés par le pont.'],
  ['Se omitirán estos ajustes no compatibles:','These unsupported settings will be skipped:','Ces réglages incompatibles seront ignorés :'],
  ['La sustitución puede continuar con los ajustes compatibles.','The replacement can continue with compatible settings.','Le remplacement peut continuer avec les réglages compatibles.'],
  ['Continuar con ajustes compatibles','Continue with compatible settings','Continuer avec les réglages compatibles'],
  ['Los tipos Hue de las luces no coinciden; solo se copiarán propiedades compatibles.','The Hue light types differ; only compatible properties will be copied.','Les types de lumières Hue diffèrent ; seules les propriétés compatibles seront copiées.'],
  ['Estado actual: se omiten brillo no compatible(s).','Current state: unsupported brightness is skipped.','État actuel : luminosité incompatible ignorée.'],
].map(([es,en,fr])=>[es,{en,fr}]));
let language = (()=>{try{return localStorage.getItem('hue-studio-language')||((navigator.language||'es').slice(0,2).toLowerCase());}catch{return 'es';}})();
if(!['es','en','fr'].includes(language))language='es';
const originals = new WeakMap();
const originalAttributes = new WeakMap();
function translate(value){
  if(language==='es')return value;
  const phrase=String(value).trim();
  const direct=translations[phrase]?.[language];
  if(direct)return String(value).replace(phrase,direct);
  if(phrase.startsWith('· '))return String(value).replace(phrase,'· '+translate(phrase.slice(2)));
  const format=(pattern,fn)=>{const match=phrase.match(pattern);return match?String(value).replace(phrase,fn(...match.slice(1))):null;};
  return format(/^Copiar el nombre «(.+)» al dispositivo nuevo$/, name=>language==='en'?`Copy the name “${name}” to the new device`:`Copier le nom « ${name} » sur le nouvel appareil`)
    || format(/^Copiar al dispositivo nuevo el estado actual compatible$/, ()=>language==='en'?'Copy the compatible current state to the new device':'Copier l’état actuel compatible sur le nouvel appareil')
    || format(/^Copiar los ajustes compatibles del sensor$/, ()=>language==='en'?'Copy compatible sensor settings':'Copier les réglages compatibles du capteur')
    || format(/^Actualizar el dispositivo en el espacio «(.+)»$/, name=>language==='en'?`Update the device in “${name}”`:`Mettre à jour l’appareil dans « ${name} »`)
    || format(/^Copiar el estado de la luz en la escena «(.+)»$/, name=>language==='en'?`Copy the light state in scene “${name}”`:`Copier l’état de la lumière dans la scène « ${name} »`)
    || format(/^Cambiar la luz asociada a la escena «(.+)»$/, name=>language==='en'?`Replace the light in scene “${name}”`:`Remplacer la lumière dans la scène « ${name} »`)
    || format(/^Actualizar referencias en la automatización «(.+)»$/, name=>language==='en'?`Update references in automation “${name}”`:`Mettre à jour les références dans l’automatisation « ${name} »`)
    || format(/^Actualizar referencias en el horario «(.+)»$/, name=>language==='en'?`Update references in schedule “${name}”`:`Mettre à jour les références dans le programme « ${name} »`)
    || format(/^Actualizar referencias en el enlace «(.+)»$/, name=>language==='en'?`Update references in link “${name}”`:`Mettre à jour les références dans le lien « ${name} »`)
    || format(/^No se encontraron referencias adicionales que actualizar\.$$/, ()=>language==='en'?'No additional references need updating.':'Aucune autre référence à mettre à jour.')
    || format(/^No se puede continuar todavía\.$$/, ()=>language==='en'?'Cannot continue yet.':'Impossible de continuer pour le moment.')
    || format(/^La comprobación no encontró incompatibilidades en los recursos que expone la API v1 de este bridge\. Se guardará una copia antes de aplicar\.$$/, ()=>language==='en'?'The check found no incompatibilities in resources exposed by this bridge’s v1 API. A backup will be saved before applying.':'La vérification n’a trouvé aucune incompatibilité dans les ressources exposées par l’API v1 de ce pont. Une sauvegarde sera créée avant application.')
    || format(/^El tipo Hue de los dispositivos no coincide o no está disponible\.$$/, ()=>language==='en'?'The Hue device types do not match or are unavailable.':'Les types d’appareils Hue sont différents ou indisponibles.')
    || format(/^Los sensores no tienen el mismo modelo verificable; no se puede garantizar que sus eventos y ajustes sean equivalentes\.$$/, ()=>language==='en'?'The sensors do not have the same verified model; equivalent events and settings cannot be guaranteed.':'Les capteurs n’ont pas le même modèle vérifiable ; l’équivalence des événements et réglages ne peut pas être garantie.')
    || format(/^La luz nueva no admite temperatura de color usada por la anterior\.$$/, ()=>language==='en'?'The new light does not support the color temperature used by the old one.':'La nouvelle lumière ne prend pas en charge la température de couleur de l’ancienne.')
    || format(/^La luz nueva no admite color usado por la anterior\.$$/, ()=>language==='en'?'The new light does not support the color used by the old one.':'La nouvelle lumière ne prend pas en charge la couleur de l’ancienne.')
    || format(/^El dispositivo anterior usa un efecto de luz que no se puede verificar en el destino\.$$/, ()=>language==='en'?'The old device uses a light effect that cannot be verified on the target.':'L’ancien appareil utilise un effet lumineux impossible à vérifier sur la cible.')
    || format(/^La verificación encontró referencias al dispositivo anterior\. Se conserva y no se eliminará\.$$/, ()=>language==='en'?'Verification found references to the old device. It will be kept.':'La vérification a trouvé des références à l’ancien appareil. Il sera conservé.')
    || format(/^La verificación no confirmó el nombre en el dispositivo nuevo\. Se conserva el anterior\.$$/, ()=>language==='en'?'The new device name was not verified. The old device is kept.':'Le nom du nouvel appareil n’a pas été vérifié. L’ancien est conservé.')
    || format(/^La verificación no confirmó el estado copiado\. Se conserva el anterior\.$$/, ()=>language==='en'?'The copied state was not verified. The old device is kept.':'L’état copié n’a pas été vérifié. L’ancien appareil est conservé.')
    || format(/^La verificación no confirmó los ajustes copiados\. Se conserva el anterior\.$$/, ()=>language==='en'?'The copied settings were not verified. The old device is kept.':'Les réglages copiés n’ont pas été vérifiés. L’ancien appareil est conservé.')
    || format(/^La configuración cambió desde la vista previa\. Revisa una nueva antes de continuar\.$$/, ()=>language==='en'?'The configuration changed after preview. Create a new preview before continuing.':'La configuration a changé depuis l’aperçu. Vérifiez un nouvel aperçu avant de continuer.')
    || format(/^El bridge cambió mientras se creaba la copia\. Genera una vista previa nueva\.$$/, ()=>language==='en'?'The bridge changed while the backup was being created. Create a new preview.':'Le pont a changé pendant la sauvegarde. Créez un nouvel aperçu.')
    || format(/^La vista previa encontró referencias que no se pueden sustituir con seguridad\.$$/, ()=>language==='en'?'The preview found references that cannot be replaced safely.':'L’aperçu a trouvé des références qui ne peuvent pas être remplacées sans risque.')
    || format(/^El dispositivo nuevo ya no está en el bridge\. Se conserva el anterior\.$$/, ()=>language==='en'?'The new device is no longer on the bridge. The old one is kept.':'Le nouvel appareil n’est plus sur le pont. L’ancien est conservé.')
    || format(/^El bridge no confirmó la retirada del dispositivo anterior\.$$/, ()=>language==='en'?'The bridge did not confirm removal of the old device.':'Le pont n’a pas confirmé la suppression de l’ancien appareil.')
    || format(/^Retirar el dispositivo anterior$/, ()=>language==='en'?'Remove the old device':'Supprimer l’ancien appareil')
    || format(/^La escena «(.+)» tiene referencias incompletas a la luz; no se puede sustituir con seguridad\.$$/, name=>language==='en'?`Scene “${name}” has incomplete light references; it cannot be replaced safely.`:`La scène « ${name} » a des références de lumière incomplètes ; le remplacement n’est pas sûr.`)
    || format(/^Escena «(.+)»: La luz nueva no admite temperatura de color usada por la anterior\.$$/, name=>language==='en'?`Scene “${name}”: the new light does not support the old color temperature.`:`Scène « ${name} » : la nouvelle lumière ne prend pas en charge l’ancienne température de couleur.`)
    || format(/^Escena «(.+)»: (.+)$/, (name,reason)=>language==='en'?`Scene “${name}”: ${translate(reason)}`:`Scène « ${name} » : ${translate(reason)}`)
    || format(/^Copiar los ajustes de encendido compatibles$/, ()=>language==='en'?'Copy compatible power-on settings':'Copier les réglages de démarrage compatibles')
    || format(/^La luz nueva no expone los ajustes de encendido de la luz anterior\.$$/, ()=>language==='en'?'The new light does not expose the old light’s power-on settings.':'La nouvelle lumière n’expose pas les réglages de démarrage de l’ancienne.')
    || format(/^El sensor nuevo no expone estos ajustes del anterior: (.+)\.$/, keys=>language==='en'?`The new sensor does not expose these old settings: ${keys}.`:`Le nouveau capteur n’expose pas ces anciens réglages : ${keys}.`)
    || format(/^No se pudo verificar el cambio en el bridge\. Se conserva el dispositivo anterior\.$/, ()=>language==='en'?'The bridge change could not be verified. The old device is kept.':'Le changement n’a pas pu être vérifié sur le pont. L’ancien appareil est conservé.')
    || format(/^El nombre del dispositivo anterior está vacío o supera los 32 caracteres\.$/, ()=>language==='en'?'The old device name is empty or longer than 32 characters.':'Le nom de l’ancien appareil est vide ou dépasse 32 caractères.')
    || format(/^Hay una referencia no reconocida en (.+) «(.+)»; no se cambiará el dispositivo\.$$/, (kind,name)=>language==='en'?`An unrecognized reference exists in ${kind} “${name}”; the device will not be changed.`:`Une référence inconnue existe dans ${kind} « ${name} » ; l’appareil ne sera pas remplacé.`)
    || format(/^(\d+) cambios aplicados\. Copia previa:$/, n=>`${n} ${language==='en'?'changes applied. Pre-change backup:':'modifications appliquées. Sauvegarde préalable :'}`)
    || format(/^cambios propuestos; la luz o sensor anterior se retirará al final, después de verificar las referencias\.$/, ()=>language==='en'?'proposed changes; the old light or sensor will be removed last, after references are verified.':'modifications proposées ; l’ancienne lumière ou l’ancien capteur sera supprimé en dernier, après vérification des références.')
    || format(/^(\d+) luces · (Habitación|Zona|LightGroup)$/, (n,type)=>`${n} ${language==='en'?'lights':'lumières'} · ${translate(type)}`)
    || format(/^(\d+) luces$/, n=>`${n} ${language==='en'?'lights':'lumières'}`)
    || format(/^(\d+) (luces encendidas|apagadas|luces sin conexión|zonas configuradas)$/, (n,label)=>`${n} ${({en:{'luces encendidas':'lights on','apagadas':'off','luces sin conexión':'offline lights','zonas configuradas':'configured zones'},fr:{'luces encendidas':'lumières allumées','apagadas':'éteintes','luces sin conexión':'lumières hors ligne','zonas configuradas':'zones configurées'}})[language][label]}`)
    || format(/^(\d+) relaciones$/, n=>`${n} ${language==='en'?'relationships':'relations'}`)
    || format(/^(Luz|Bridge Hue|Room|Zone|LightGroup) · (\d+) relaciones$/, (type,n)=>`${translate(type)} · ${n} ${language==='en'?'relationships':'relations'}`)
    || format(/^(Luz|Escena|Sensor|Room|Zone|LightGroup) ↗$/, type=>`${translate(type)} ↗`)
    || format(/^Mostrar relaciones de (.+)$/, name=>`${language==='en'?'Show relationships for':'Afficher les relations de'} ${name}`)
    || format(/^(Apagar|Encender) (.+)$/, (action,name)=>`${translate(action)} ${name}`)
    || format(/^Brillo de (.+)$/, name=>`${language==='en'?'Brightness of':'Luminosité de'} ${name}`)
    || format(/^Se eliminará (.+) del bridge\. Se creará una copia completa antes de eliminarlo\.$/, name=>`${translate('Se eliminará')} ${name} ${translate('del bridge. Se creará una copia completa antes de eliminarlo.')}`)
    || format(/^(\d+)% brillo$/, n=>`${n}% ${language==='en'?'brightness':'luminosité'}`)
    || format(/^(.+), a tu manera\.$/, name=>`${name}${language==='en'?', your way.':' à votre façon.'}`)
    || format(/^Recursos omitidos \((\d+)\)$/, n=>`${language==='en'?'Skipped resources':'Ressources ignorées'} (${n})`)
    || format(/^(\d+) operaciones propuestas · (\d+) recursos omitidos\.$/, (a,b)=>`${a} ${language==='en'?'proposed operations':'opérations proposées'} · ${b} ${language==='en'?'skipped resources':'ressources ignorées'}.`)
    || format(/^(\d+) operaciones propuestas ·$/, n=>`${n} ${language==='en'?'proposed operations':'opérations proposées'} ·`)
    || format(/^(\d+) de (\d+) operaciones completadas\.$/, (a,b)=>`${a} ${language==='en'?'of':'sur'} ${b} ${language==='en'?'operations completed.':'opérations terminées.'}`)
    || format(/^(\d+) recursos omitidos según la vista previa\. La copia previa queda disponible en Copias de seguridad\. El informe se guarda en last-restore\.json\.$/, n=>language==='en'?`${n} resources skipped as previewed. The pre-restore backup is available under Backups. The report is saved to last-restore.json.`:`${n} ressources ignorées comme indiqué dans l’aperçu. La sauvegarde préalable est disponible dans Sauvegardes. Le rapport est enregistré dans last-restore.json.`)
    || format(/^([\d.]+) KB$/, size=>`${size} KB`)
    || value;
}
function localize(root=document.body){
  document.documentElement.lang=language;
  document.title=language==='en'?'Hue Studio · Your connected home':language==='fr'?'Hue Studio · Votre maison connectée':'Hue Studio · Tu hogar, conectado';
  const selector=document.querySelector('#language');if(selector)selector.value=language;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
    const node=walker.currentNode;
    if(node.parentElement?.closest('pre,textarea,script,style,[data-no-i18n],.card h3,.relation-item span,.relation-details-head h2,.graph .node text,.graph .node title'))continue;
    if(node.parentElement?.closest('.table-wrap td.name')&&!node.parentElement.closest('small'))continue;
    if(!originals.has(node))originals.set(node,node.nodeValue);
    node.nodeValue=translate(originals.get(node));
  }
  for(const element of root.querySelectorAll('[placeholder],[aria-label],[title]')){
    if(element.closest('[data-no-i18n]'))continue;
    let values=originalAttributes.get(element);
    if(!values){values={};for(const attr of ['placeholder','aria-label','title'])if(element.hasAttribute(attr))values[attr]=element.getAttribute(attr);originalAttributes.set(element,values);}
    for(const [attr,original] of Object.entries(values))element.setAttribute(attr,translate(original));
  }
}
function setLanguage(value){
  if(!['es','en','fr'].includes(value))return;
  language=value;try{localStorage.setItem('hue-studio-language',value);}catch{}
  if(typeof render==='function'&&typeof state!=='undefined'&&state)render();
  localize();
}
