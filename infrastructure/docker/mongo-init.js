db.getSiblingDB('tuvi').createUser({
  user: 'tuvi_registry',
  pwd: process.env.TUVI_MONGO_PASSWORD,
  roles: [{ role: 'readWrite', db: 'tuvi' }],
})
