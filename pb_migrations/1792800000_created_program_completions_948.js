/// <reference path="../pb_data/types.d.ts" />
/**
 * #948 — `program_completions`: una fila por programa COMPLETADO (adherencia
 * ≥ 70 %, #938) y vuelta (#939).
 *
 * Por qué una colección propia y no `user_achievements`:
 * - `user_achievements` tiene índice único (user, achievement): una fila por
 *   logro. Aquí hay un logro por programa y por vuelta.
 * - «Repetir» (#939) reabre la MISMA inscripción de `user_programs` con
 *   `cycle + 1`, así que la inscripción no guarda el historial de cierres.
 *
 * La escribe el cliente al cerrar el programa (`useProgramProgress`), que es
 * quien calcula la adherencia; los logros acumulados (1, 3 y 5 programas) se
 * DERIVAN contando filas (`lib/achievements.ts`), como los de racha.
 *
 * Índice único (user_program, cycle): un cierre por vuelta aunque dos
 * dispositivos cierren a la vez. Sin update: el historial no se reescribe.
 * `program` no es obligatorio ni en cascada: si se borra el programa la fila
 * se queda con el nombre fotografiado en `program_name`.
 * Ids de campo FIJOS (feedback_migration_safety).
 */
migrate((app) => {
  try {
    app.findCollectionByNameOrId("program_completions")
    return // ya creada desde otra rama
  } catch (e) { /* no existe: se crea */ }

  const collection = new Collection({
    "id": "pbc_948000001",
    "name": "program_completions",
    "type": "base",
    "system": false,
    "listRule": "user = @request.auth.id",
    "viewRule": "user = @request.auth.id",
    "createRule": "@request.auth.id != \"\" && @request.body.user = @request.auth.id && @request.body.user_program.user = @request.auth.id",
    "updateRule": null,
    "deleteRule": null,
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text3208210256",
        "max": 15,
        "min": 15,
        "name": "id",
        "pattern": "^[a-z0-9]+$",
        "presentable": false,
        "primaryKey": true,
        "required": true,
        "system": true,
        "type": "text"
      },
      {
        "cascadeDelete": true,
        "collectionId": "_pb_users_auth_",
        "hidden": false,
        "id": "relation_pc_user",
        "maxSelect": 1,
        "minSelect": 0,
        "name": "user",
        "presentable": false,
        "required": true,
        "system": false,
        "type": "relation"
      },
      {
        "cascadeDelete": true,
        "collectionId": "pbc_4176526388",
        "hidden": false,
        "id": "relation_pc_user_program",
        "maxSelect": 1,
        "minSelect": 0,
        "name": "user_program",
        "presentable": false,
        "required": true,
        "system": false,
        "type": "relation"
      },
      {
        "cascadeDelete": false,
        "collectionId": "pbc_2970041692",
        "hidden": false,
        "id": "relation_pc_program",
        "maxSelect": 1,
        "minSelect": 0,
        "name": "program",
        "presentable": false,
        "required": false,
        "system": false,
        "type": "relation"
      },
      {
        "autogeneratePattern": "",
        "hidden": false,
        "id": "text_pc_program_name",
        "max": 200,
        "min": 0,
        "name": "program_name",
        "pattern": "",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "text"
      },
      {
        "hidden": false,
        "id": "number_pc_cycle",
        "max": 99,
        "min": 0,
        "name": "cycle",
        "onlyInt": true,
        "presentable": false,
        "required": false,
        "system": false,
        "type": "number"
      },
      {
        "hidden": false,
        "id": "number_pc_adherence",
        "max": 100,
        "min": 0,
        "name": "adherence_pct",
        "onlyInt": true,
        "presentable": false,
        "required": false,
        "system": false,
        "type": "number"
      },
      {
        "hidden": false,
        "id": "number_pc_sessions_done",
        "max": null,
        "min": 0,
        "name": "sessions_done",
        "onlyInt": true,
        "presentable": false,
        "required": false,
        "system": false,
        "type": "number"
      },
      {
        "hidden": false,
        "id": "number_pc_sessions_planned",
        "max": null,
        "min": 0,
        "name": "sessions_planned",
        "onlyInt": true,
        "presentable": false,
        "required": false,
        "system": false,
        "type": "number"
      },
      {
        "hidden": false,
        "id": "number_pc_duration_weeks",
        "max": null,
        "min": 0,
        "name": "duration_weeks",
        "onlyInt": true,
        "presentable": false,
        "required": false,
        "system": false,
        "type": "number"
      },
      {
        "hidden": false,
        "id": "date_pc_completed_at",
        "max": "",
        "min": "",
        "name": "completed_at",
        "presentable": false,
        "required": false,
        "system": false,
        "type": "date"
      },
      {
        "hidden": false,
        "id": "autodate_pc_created",
        "name": "created",
        "onCreate": true,
        "onUpdate": false,
        "presentable": false,
        "system": false,
        "type": "autodate"
      }
    ],
    "indexes": [
      "CREATE UNIQUE INDEX idx_pc_enrollment_cycle ON program_completions (user_program, cycle)",
      "CREATE INDEX idx_pc_user ON program_completions (user)"
    ]
  })

  return app.save(collection)
}, (app) => {
  try {
    app.delete(app.findCollectionByNameOrId("program_completions"))
  } catch (e) { /* ya no estaba */ }
})
