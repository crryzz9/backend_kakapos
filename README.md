# E-commerce Full Stack sobre merch de kakapos 🦜

Backend de un e-commerce de merchandising de kakapos.

## Tecnologías

* Node.js
* Express
* MongoDB
* Mongoose
* Docker
* dotenv
* nodemon (desarrollo)

## Estructura del proyecto

```text
backend_kakapos/
├── docker/
│   ├── docker-compose.yml
│   └── .env                  (credenciales de MongoDB, no se sube a git)
├── api/
│   ├── src/
│   │   ├── index.js
│   │   ├── config/db.js
│   │   ├── models/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── middleware/       (auth: token JWT; errorHandler: formato de errores)
│   │   └── utils/
│   ├── seed.js               (datos de prueba: usuarios y categorías)
│   ├── .env                  (cadena de conexión y secretos JWT, no se sube a git)
│   └── package.json
├── postman/                  (colecciones Categoria, Producte, Usuari y Carrito, y entorno local)
└── docs/
    ├── diagrams/             (diagrama de dominio)
    └── adrs/                 (decisiones de arquitectura)
```

La API sigue una arquitectura en capas:

```text
Petición HTTP → Ruta → Controlador → Servicio → Modelo → MongoDB
```

* **Ruta:** define el endpoint.
* **Controlador:** gestiona la parte HTTP (`req` y `res`).
* **Servicio:** contiene la lógica de negocio.
* **Modelo:** esquema de Mongoose con sus validaciones e índices.

## Ejecución

### 1. Clonar el repositorio

```bash
git clone https://github.com/crryzz9/backend_kakapos
```

### 2. Entrar en la carpeta del proyecto

```bash
cd backend_kakapos
```

### 3. Configurar las variables de entorno de Docker

Dentro de la carpeta `docker/` crea un archivo `.env` con las credenciales de MongoDB:

```text
MONGO_USER=<tu_usuario>
MONGO_PASSWORD=<tu_contraseña>
```

### 4. Levantar la base de datos con Docker

Con Docker Desktop abierto:

```bash
cd docker
docker-compose up -d
```

Esto inicia un contenedor de MongoDB (`ecommerce-mongo`) accesible en `localhost:27017`, con los datos persistidos en el volumen `mongo_data`.

### 5. Instalar las dependencias de la API

```bash
cd ../api
npm install
```

### 6. Configurar las variables de entorno de la API

Dentro de la carpeta `api/` crea un archivo `.env`. Usuario y contraseña deben ser los mismos del paso 3:

```text
MONGO_URI=mongodb://<tu_usuario>:<tu_contraseña>@localhost:27017/ecommerce?authSource=admin
PORT=3000

JWT_SECRET=<cadena_larga_y_aleatoria>
JWT_EXPIRES_IN=15m

JWT_REFRESH_SECRET=<otra_cadena_larga_y_aleatoria>
JWT_REFRESH_EXPIRES_IN=7d
```

Los dos secretos deben ser distintos. `JWT_EXPIRES_IN` es la duración del access token (en local se puede bajar, por ejemplo a `120s`, para probar la renovación).

### 7. Ejecutar el proyecto

```bash
npm run dev
```

Si todo va bien, la terminal muestra:

```text
MongoDB connectat correctament
Servidor escoltant al port 3000
```

El servidor estará disponible en:

```text
http://localhost:3000
```

### 8. Datos de prueba (opcional)

Con la API en marcha, en otra terminal dentro de `api/`:

```bash
node seed.js
```

Crea 5 usuarios de prueba (`pere@example.com`, `marta@example.com`…, todos con la contraseña `Contrasenya-Prova-2026`) y 5 categorías, una de ellas desactivada.

## Endpoints

### Categorías (`/api/categories`)

| Método | URL | Descripción |
|---|---|---|
| GET | `/api/categories` | Lista las categorías (con filtros y paginación, ver más abajo) |
| GET | `/api/categories/:id` | Obtiene una categoría |
| POST | `/api/categories` | Crea una categoría (`nom` y `slug` obligatorios; el `slug` es único) |
| PUT | `/api/categories/:id` | Modifica una categoría |
| DELETE | `/api/categories/:id` | Elimina una categoría |

### Productos (`/api/productes`)

| Método | URL | Descripción |
|---|---|---|
| GET | `/api/productes` | Lista todos los productos |
| GET | `/api/productes/:id` | Obtiene un producto |
| POST | `/api/productes` | Crea un producto |
| PUT | `/api/productes/:id` | Modifica un producto |
| DELETE | `/api/productes/:id` | Elimina un producto |

Ejemplo de cuerpo para `POST /api/productes`:

```json
{
  "nom": "Samarreta Kakapos",
  "descripcio": "Samarreta oficial",
  "preu": 19.99,
  "estoc": 50,
  "categoriaId": "507f1f77bcf86cd799439011"
}
```
### Usuarios (`/api/usuaris`)

| Método | URL | Descripción |
|---|---|---|
| POST | `/api/usuaris` | Crea un usuario |
| GET | `/api/usuaris` | Lista los usuarios |
| GET | `/api/usuaris/:id` | Obtiene un usuario |
| PUT | `/api/usuaris/:id` | Modifica `nom`, `email` o `password` |
| DELETE | `/api/usuaris/:id` | Desactiva el usuario (`actiu: false`), sin borrarlo |

Ejemplo de cuerpo para `POST /api/usuaris`:

```json
{
  "nom": "Anna Prova",
  "email": "anna@example.com",
  "password": "Contrasenya-Prova-2026"
}
```

Notas:

* La contraseña tiene entre 12 y 72 caracteres, y se guarda como hash con bcrypt. Nunca se guarda ni se devuelve en texto plano.
* El servidor asigna `rol: client`. Los campos `rol`, `actiu` y `passwordHash` no se aceptan desde el cuerpo.
* **Aviso:** estas rutas de gestión de usuarios todavía no tienen autenticación. Solo se deben usar en local y con datos ficticios.

### Autenticación (`/api/usuaris`)

| Método | URL | Cuerpo | Descripción |
|---|---|---|---|
| POST | `/api/usuaris/registre` | `{ nom, email, password }` | Registro de un cliente |
| POST | `/api/usuaris/login` | `{ email, password }` | Devuelve `{ accessToken, refreshToken, usuari }` |
| POST | `/api/usuaris/refresh` | `{ refreshToken }` | Devuelve un par de tokens nuevo |
| POST | `/api/usuaris/logout` | `{ refreshToken }` | Revoca el refresh token |
| GET | `/api/usuaris/perfil` | — | Datos del usuario del token (ruta protegida) |

Notas:

* Las rutas protegidas necesitan la cabecera `Authorization: Bearer <accessToken>`. Sin token responden **401** `NO_TOKEN`; con el token caducado, **401** `TOKEN_EXPIRED`.
* **Rotación:** cada `refresh` revoca el refresh token usado. Si se intenta reutilizar uno ya revocado, se cierran todas las sesiones del usuario (**401** `TOKEN_REUSED`).
* Los refresh tokens se guardan en la base de datos como hash, nunca en texto plano.

### Carrito (`/api/carrito`)

Todas las rutas necesitan la cabecera `Authorization: Bearer <accessToken>` (se obtiene con `POST /api/usuaris/login`). Cada usuario solo ve y modifica su propio carrito, que se crea automáticamente la primera vez.

| Método | URL | Descripción |
|---|---|---|
| GET | `/api/carrito` | Devuelve el carrito del usuario |
| POST | `/api/carrito` | Añade unidades de un producto, comprobando el stock |
| PUT | `/api/carrito/:producteId` | Cambia la cantidad (`{ "quantitat": 2 }`), comprobando el stock |
| DELETE | `/api/carrito/:producteId` | Quita un producto del carrito |

Ejemplo de cuerpo para `POST /api/carrito` (`quantitat` es opcional, por defecto 1):

```json
{
  "producteId": "6ad87d2a1827627656fda0a0",
  "quantitat": 1
}
```

Las tres rutas responden con el carrito actualizado, como lista de líneas:

```json
{
  "success": true,
  "data": [{ "producte": { "_id": "…", "nom": "Gorra Kakapos x New Era", "preu": 34.95, "estoc": 25 }, "quantitat": 2 }]
}
```

Notas:

* Si el producto tiene `estoc: 0`, responde **409** `SENSE_ESTOC`.
* Si la cantidad del carrito más la pedida supera el `estoc`, responde **409** `ESTOC_INSUFICIENT` con un mensaje como «Només queden 2 unitats de … i ja en tens 2 al carret».
* Añadir al carrito no descuenta el stock: solo lo comprueba. El stock se descontará al hacer la compra.

## Filtros, ordenación y paginación

Disponibles en `GET /api/categories` y `GET /api/usuaris`:

| Parámetro | Ejemplo | Descripción |
|---|---|---|
| `actiu` | `?actiu=true` | Filtra por activos o inactivos |
| `nom` | `?nom=anna` | Nombres que contienen el texto |
| `sort` | `?sort=nom` o `?sort=-createdAt` | Ordena por un campo permitido (`-` para descendente) |
| `page` | `?page=2` | Página, entero positivo (por defecto 1) |
| `limit` | `?limit=5` | Resultados por página (por defecto 10, máximo 50) |

Respuesta:

```json
{
  "success": true,
  "data": [],
  "pagination": { "page": 1, "limit": 10, "total": 25, "totalPages": 3 }
}
```

## Formato de errores

Todos los errores tienen el mismo formato:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Les dades no són vàlides",
    "details": [{ "field": "nom", "message": "El nom és obligatori" }]
  }
}
```

| Código | Significado |
|---|---|
| 200 | Consulta correcta |
| 201 | Recurso creado |
| 204 | Eliminación o baja, sin cuerpo |
| 400 | ID o datos incorrectos |
| 401 | Falta el token o no es válido |
| 404 | Recurso inexistente |
| 409 | Email o slug duplicado, o stock insuficiente |
| 422 | Error de validación |
| 500 | Error inesperado |

## Postman

En `postman/` están las colecciones **Categoria**, **Producte**, **Usuari** y **Carrito**, y el entorno **Ecommerce Local**:

1. Importa la carpeta `postman/` en Postman y selecciona el entorno **Ecommerce Local**.
2. Pon `baseUrl` = `http://localhost:3000` en el entorno.
3. Para las rutas protegidas (perfil y carrito), ejecuta antes `login` de la colección Usuari: guarda `accessToken` y `refreshToken` en el entorno.

## Modelos de datos

Los modelos de Mongoose están en `api/src/models/`: `Usuari`, `Adreca`, `UsuariAdreca`, `Categoria`, `Proveidor`, `Producte`, `Comanda`, `ComandaProducte`, `Ressenya`, `Pagament`, `Carrito`, `CarritoProducte` y `MovimentEstoc`.

El diagrama de dominio está en `docs/diagrams/` y las decisiones de arquitectura en `docs/adrs/`.

## Autor

Victor Reig Herrera