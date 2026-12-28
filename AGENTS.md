# Hue Studio

## Criterios para continuar el proyecto

- Conserva el menú lateral y el diseño e interacción de **Relaciones**, tal como pidió el usuario. La gestión se desarrolla en **Dispositivos** y **Zonas**.
- Usa [el prototipo de gestión](prototipo-gestion.html) como referencia visual. Sus dos Bridge y los traslados entre ellos son simulados. La aplicación administra un Bridge activo cada vez.
- Mantén la comunicación, el encendido y el origen de los datos como estados independientes. Una exportación permite explorar las asignaciones en modo de solo lectura.
- Conserva la confirmación y la alternativa **Asignar o mover…** al arrastre. Una luz puede pertenecer a varias zonas.

## Implementación y comprobaciones

La vista de gestión está en `management()` de `hue_studio/static/app.js`. El servidor procesa los cambios de asignación en `/api/assignment`, en `hue_studio/server.py`. El [README](README.md) describe el arranque, las pruebas y el flujo de uso.

Queda por validar el arrastre en navegador y la escritura con hardware real. La transferencia física entre Bridge sigue pendiente. La baja directa de dispositivos ofrece copia previa opcional. La sustitución guiada existente tiene su propio flujo de verificación.
