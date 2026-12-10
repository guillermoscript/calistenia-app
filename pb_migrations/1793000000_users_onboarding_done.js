/// <reference path="../pb_data/types.d.ts" />

/**
 * Persiste `onboarding_done` en el registro `users` para que el estado del
 * onboarding viaje entre dispositivos (web ↔ móvil) y no dependa solo de
 * localStorage.
 *
 * Compatible hacia atrás: los clientes antiguos siguen leyendo localStorage y
 * recuperando por `activeProgram`; el backfill marca como completado a quien
 * ya tiene programa asignado o nivel guardado.
 */
migrate((app) => {
  const users = app.findCollectionByNameOrId("users")
  if (!users.fields.find((f) => f.name === "onboarding_done")) {
    users.fields.add(new Field({
      name: "onboarding_done",
      type: "bool",
      required: false,
    }))
    app.save(users)
  }

  app.db()
    .newQuery(
      "UPDATE users SET onboarding_done = 1 " +
      "WHERE (level IS NOT NULL AND level != '') " +
      "OR id IN (SELECT DISTINCT user FROM user_programs)"
    )
    .execute()
}, (app) => {
  const users = app.findCollectionByNameOrId("users")
  const field = users.fields.find((f) => f.name === "onboarding_done")
  if (field) users.fields.removeById(field.id)
  app.save(users)
})
