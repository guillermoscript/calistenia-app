/// <reference path="../pb_data/types.d.ts" />
/**
 * #947 — `program_retests`: el re-test opcional de la pantalla de cierre.
 *
 * Una fila por inscripción y vuelta (#939), como `program_completions` (#948):
 * índice único (user_program, cycle). `results` es un json con SOLO las pruebas
 * hechas (`push_ups`, `pull_ups`, `squats`, `plank_seconds`): una clave
 * ausente es «no la hizo», que no es lo mismo que un 0, y un `number` vacío de
 * PocketBase llega como 0. Lo valida y recorta `lib/programRetest.ts`.
 *
 * Sin update ni delete: es una medición, no se reescribe. Ids de campo FIJOS
 * (feedback_migration_safety).
 */
migrate((app) => {
  try {
    app.findCollectionByNameOrId("program_retests")
    return // ya creada desde otra rama
  } catch (e) { /* no existe: se crea */ }

  const collection = new Collection({
    "id": "pbc_947000001",
    "name": "program_retests",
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
        "id": "relation_prt_user",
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
        "id": "relation_prt_user_program",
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
        "id": "relation_prt_program",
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
        "id": "text_prt_program_name",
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
        "id": "number_prt_cycle",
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
        "id": "json_prt_results",
        "maxSize": 2000,
        "name": "results",
        "presentable": false,
        "required": false,
        "system": false,
        "type": "json"
      },
      {
        "hidden": false,
        "id": "date_prt_taken_at",
        "max": "",
        "min": "",
        "name": "taken_at",
        "presentable": false,
        "required": false,
        "system": false,
        "type": "date"
      },
      {
        "hidden": false,
        "id": "autodate_prt_created",
        "name": "created",
        "onCreate": true,
        "onUpdate": false,
        "presentable": false,
        "system": false,
        "type": "autodate"
      }
    ],
    "indexes": [
      "CREATE UNIQUE INDEX idx_prt_enrollment_cycle ON program_retests (user_program, cycle)",
      "CREATE INDEX idx_prt_user ON program_retests (user)"
    ]
  })

  return app.save(collection)
}, (app) => {
  try {
    app.delete(app.findCollectionByNameOrId("program_retests"))
  } catch (e) { /* ya no estaba */ }
})
