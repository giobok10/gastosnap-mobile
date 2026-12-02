# GastoSnap

Aplicación móvil híbrida para registrar y consultar gastos personales, con soporte para fotografiar y guardar recibos. El proyecto integra una aplicación Ionic para Android y una API propia para autenticación y almacenamiento de datos.

## Vista previa de la aplicación

Un recorrido por las principales pantallas y flujos de GastoSnap.

<table>
  <tr>
    <td align="center" valign="top">
      <img src="img/01-registro.png" width="160" alt="Pantalla de registro de usuario"><br>
      <strong>Registro de usuario</strong><br>
      <sub>Creación de cuenta y validación de datos.</sub>
    </td>
    <td align="center" valign="top">
      <img src="img/02-inicio-sesion.png" width="160" alt="Pantalla de inicio de sesión"><br>
      <strong>Acceso a la cuenta</strong><br>
      <sub>Autenticación para acceder a los gastos personales.</sub>
    </td>
    <td align="center" valign="top">
      <img src="img/03-gasto-sin.foto.png" width="160" alt="Formulario de gasto sin recibo"><br>
      <strong>Registro de un gasto</strong><br>
      <sub>Formulario para gastos que no requieren recibo.</sub>
    </td>
  </tr>
  <tr>
    <td align="center" valign="top">
      <img src="img/04-gasto-con-foto.png" width="160" alt="Formulario de gasto con vista previa del recibo"><br>
      <strong>Recibo fotográfico</strong><br>
      <sub>Captura y vista previa antes de guardar el gasto.</sub>
    </td>
    <td align="center" valign="top">
      <img src="img/05-dashboard.png" width="160" alt="Resumen de gastos con filtro y total acumulado"><br>
      <strong>Resumen de gastos</strong><br>
      <sub>Consulta de movimientos, categorías y total acumulado.</sub>
    </td>
  </tr>
</table>

## Funcionalidades

- Registro e inicio de sesión con validación de campos y autenticación mediante JWT.
- Sesión persistente en el dispositivo y rutas protegidas para usuarios autenticados.
- Registro de gastos mediante formulario reactivo con validaciones de descripción, monto, categoría y fecha.
- Nota obligatoria para la categoría «Otros».
- Captura de recibos con la cámara del dispositivo, vista previa y opción para volver a tomar la fotografía.
- Fotografía requerida para gastos desde Q100.00; opcional para montos menores.
- Listado de gastos con total acumulado, filtro por categoría y eliminación con confirmación.
- Presentación del nombre del usuario y los últimos cuatro dígitos del carné en la pantalla principal.

## Tecnologías

| Aplicación móvil | Backend |
| --- | --- |
| Ionic y Angular | ASP.NET Core Web API (.NET 8) |
| TypeScript y componentes standalone | Entity Framework Core |
| Capacitor y Android | SQLite |
| Capacitor Camera y Preferences | JWT y almacenamiento de imágenes |

## Organización

```text
.
├── backend/
│   └── GastoSnap.Api/       # API, controladores, modelos y migraciones
├── frontend/
│   └── GastoSnap/           # Aplicación Ionic/Angular
└── img/                     # Imágenes de vista previa
```

En el frontend, las páginas presentan la interfaz y los servicios gestionan la comunicación HTTP. En el backend, los controladores exponen los endpoints de autenticación y gastos. La base SQLite conserva los datos y las fotografías se guardan en `wwwroot/uploads`, desde donde se sirven mediante URL.

## Ejecución local

### Backend

Requisitos: .NET 8 SDK.

```bash
cd backend/GastoSnap.Api
dotnet restore
dotnet run --launch-profile http
```

El perfil HTTP utiliza `http://localhost:5081`. Para crear o actualizar la base de datos local, ejecutar las migraciones de Entity Framework Core:

```bash
dotnet ef database update
```

### Frontend

Requisitos: Node.js y pnpm.

```bash
cd frontend/GastoSnap
pnpm install
pnpm start
```

La aplicación de desarrollo estará disponible en `http://localhost:4200`. La URL de la API se configura en `src/app/core/api.config.ts`. Para ejecutar la aplicación en un dispositivo Android físico, configura allí una dirección del backend accesible desde el dispositivo; `localhost` en Android se refiere al propio teléfono, no al equipo de desarrollo.

## API

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/auth/registro` | Crear una cuenta y emitir un token. |
| `POST` | `/auth/login` | Validar credenciales y emitir un token. |
| `POST` | `/gastos` | Registrar un gasto, con recibo opcional según el monto. |
| `GET` | `/gastos` | Consultar los gastos del usuario autenticado; admite filtro por categoría. |
| `DELETE` | `/gastos/{id}` | Eliminar un gasto propio. |

Los endpoints de gastos requieren autenticación. La API asocia cada gasto con el usuario identificado por el token y guarda las fotografías en el servidor.

## Configuración

La cadena de conexión y los parámetros de autenticación se administran mediante la configuración de ASP.NET Core. Antes de desplegar el backend, establece valores seguros para el entorno y evita utilizar claves de desarrollo en producción.
