import assert from 'node:assert/strict'
import { after, before, test, mock } from 'node:test'
import ActivityLog from '../models/ActivityLog.js'
import Incident from '../models/Incident.js'
import Service from '../models/Service.js'
import User from '../models/User.js'
import app from '../app.js'
import { startServer } from '../server.js'

const jwtSecret = 'test-secret-with-at-least-32-characters'
const originalJwtSecret = process.env.JWT_SECRET
const users = []
const services = []
const incidents = []
const activities = []

function query(value) {
  return {
    sort() {
      return this
    },
    skip() {
      return this
    },
    limit() {
      return this
    },
    select() {
      return this
    },
    populate() {
      return this
    },
    then(resolve, reject) {
      return Promise.resolve(value).then(resolve, reject)
    },
  }
}

function matches(document, filter) {
  return Object.entries(filter).every(([key, value]) => {
    if (key === '_id' || key === 'createdBy' || key === 'reporter' || key === 'service') {
      return document[key]?.toString() === value?.toString()
    }
    return document[key] === value
  })
}

function listenTestServer() {
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => resolve(server))
  })
}

async function request(server, path, { method = 'GET', cookie, body } = {}) {
  const response = await fetch(
    `http://127.0.0.1:${server.address().port}${path}`,
    {
      method,
      headers: {
        ...(cookie ? { cookie } : {}),
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    },
  )
  return {
    status: response.status,
    body: await response.json(),
    setCookie: response.headers.get('set-cookie'),
  }
}

before(() => {
  process.env.JWT_SECRET = jwtSecret

  mock.method(User, 'create', async (data) => {
    const user = new User(data)
    users.push(user)
    return user
  })
  mock.method(User, 'findOne', (filter) => ({
    select: async () => users.find((user) => matches(user, filter)) ?? null,
  }))
  mock.method(User, 'findById', (id) => query(users.find((user) => user.id === id) ?? null))
  mock.method(User, 'updateOne', async (filter, update) => {
    const user = users.find((item) => item.id === filter._id && item.tokenVersion === filter.tokenVersion)
    if (user) user.tokenVersion += update.$inc.tokenVersion
    return { matchedCount: user ? 1 : 0 }
  })

  mock.method(Service, 'create', async (data) => {
    const service = new Service(data)
    services.push(service)
    return service
  })
  mock.method(Service, 'find', (filter) =>
    query(services.filter((service) => matches(service, filter))),
  )
  mock.method(Service, 'findOne', (filter) =>
    query(services.find((service) => matches(service, filter)) ?? null),
  )
  mock.method(Service, 'findOneAndUpdate', (filter, update) => {
    const service = services.find((item) => matches(item, filter))
    if (service) Object.assign(service, update.$set)
    return query(service ?? null)
  })
  mock.method(Service, 'countDocuments', async (filter) =>
    services.filter((service) => matches(service, filter)).length,
  )
  mock.method(Service, 'exists', async (filter) =>
    services.some((service) => matches(service, filter)) ? { _id: 'exists' } : null,
  )
  mock.method(Service.prototype, 'deleteOne', async function deleteOne() {
    const index = services.findIndex((service) => service.id === this.id)
    if (index >= 0) services.splice(index, 1)
  })

  mock.method(Incident, 'create', async (data) => {
    const incident = new Incident(data)
    incidents.push(incident)
    return incident
  })
  mock.method(Incident, 'find', (filter) =>
    query(incidents.filter((incident) => matches(incident, filter))),
  )
  mock.method(Incident, 'findOne', (filter) =>
    query(incidents.find((incident) => matches(incident, filter)) ?? null),
  )
  mock.method(Incident, 'findById', (id) =>
    query(incidents.find((incident) => incident.id === id) ?? null),
  )
  mock.method(Incident, 'countDocuments', async (filter) =>
    incidents.filter((incident) => matches(incident, filter)).length,
  )
  mock.method(Incident, 'exists', async (filter) =>
    incidents.some((incident) => matches(incident, filter)) ? { _id: 'exists' } : null,
  )
  mock.method(Incident.prototype, 'save', async function save() {
    return this
  })

  mock.method(ActivityLog, 'create', async (data) => {
    const activity = new ActivityLog(data)
    activities.push(activity)
    return activity
  })
  mock.method(ActivityLog, 'find', (filter) =>
    query(activities.filter((activity) =>
      filter.incident.$in.some((id) => id.toString() === activity.incident.toString()),
    )),
  )
  mock.method(ActivityLog, 'countDocuments', async (filter) =>
    activities.filter((activity) =>
      filter.incident.$in.some((id) => id.toString() === activity.incident.toString()),
    ).length,
  )
})

after(() => {
  mock.restoreAll()
  if (originalJwtSecret === undefined) {
    delete process.env.JWT_SECRET
  } else {
    process.env.JWT_SECRET = originalJwtSecret
  }
})

test('startup does not listen when MongoDB connection fails', async () => {
  let listened = false
  const originalError = console.error
  console.error = () => {}
  try {
    const result = await startServer({
      databaseConnect: async () => {
        throw new Error('connection string must not be logged')
      },
      listen: () => {
        listened = true
      },
    })
    assert.equal(result, null)
    assert.equal(listened, false)
  } finally {
    console.error = originalError
  }
})

test('auth, service ownership, incident validation and activity access', async (t) => {
  const server = await listenTestServer()
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()))
  }))

  const health = await request(server, '/api/health')
  assert.equal(health.status, 200)
  assert.deepEqual(health.body, { status: 'ok' })

  const aliceRegister = await request(server, '/api/auth/register', {
    method: 'POST',
    body: { name: 'Alice', email: ' Alice@Example.com ', password: 'password-123' },
  })
  assert.equal(aliceRegister.status, 202)
  assert.deepEqual(aliceRegister.body, {
    success: true,
    data: { message: 'Registration request processed' },
  })

  const duplicateRegister = await request(server, '/api/auth/register', {
    method: 'POST',
    body: { name: 'Other', email: 'alice@example.com', password: 'another-password' },
  })
  assert.equal(duplicateRegister.status, aliceRegister.status)
  assert.deepEqual(duplicateRegister.body, aliceRegister.body)

  const badLogin = await request(server, '/api/auth/login', {
    method: 'POST',
    body: { email: 'alice@example.com', password: 'wrong-password' },
  })
  assert.equal(badLogin.status, 401)

  const aliceLogin = await request(server, '/api/auth/login', {
    method: 'POST',
    body: { email: 'ALICE@example.com', password: 'password-123' },
  })
  assert.equal(aliceLogin.status, 200)
  assert.equal(aliceLogin.body.data.user.email, 'alice@example.com')
  assert.equal('passwordHash' in aliceLogin.body.data.user, false)
  assert.equal('token' in aliceLogin.body.data, false)
  assert.match(aliceLogin.setCookie, /HttpOnly/i)
  assert.match(aliceLogin.setCookie, /SameSite=Lax/i)
  assert.match(aliceLogin.setCookie, /Path=\/api/i)
  const aliceCookie = aliceLogin.setCookie.split(';')[0]

  const me = await request(server, '/api/auth/me', { cookie: aliceCookie })
  assert.equal(me.status, 200)
  assert.equal(me.body.data.user.name, 'Alice')

  const bobRegister = await request(server, '/api/auth/register', {
    method: 'POST',
    body: { name: 'Bob', email: 'bob@example.com', password: 'password-456' },
  })
  assert.equal(bobRegister.status, 202)
  const bobLogin = await request(server, '/api/auth/login', {
    method: 'POST',
    body: { email: 'bob@example.com', password: 'password-456' },
  })
  assert.equal(bobLogin.status, 200)
  const bobCookie = bobLogin.setCookie.split(';')[0]

  const serviceResponse = await request(server, '/api/services', {
    method: 'POST',
    cookie: aliceCookie,
    body: { name: 'Payments', description: 'Payment processing' },
  })
  assert.equal(serviceResponse.status, 201)
  const serviceId = serviceResponse.body.data.service._id

  const foreignService = await request(server, `/api/services/${serviceId}`, {
    cookie: bobCookie,
  })
  assert.equal(foreignService.status, 404)

  const serviceUpdate = await request(server, `/api/services/${serviceId}`, {
    method: 'PATCH',
    cookie: aliceCookie,
    body: { name: 'Payments API' },
  })
  assert.equal(serviceUpdate.status, 200)
  assert.equal(serviceUpdate.body.data.service.name, 'Payments API')

  const invalidIncident = await request(server, '/api/incidents', {
    method: 'POST',
    cookie: aliceCookie,
    body: {
      title: 'Broken',
      description: 'The service is failing',
      severity: 'urgent',
      serviceId,
    },
  })
  assert.equal(invalidIncident.status, 400)
  assert.equal(invalidIncident.body.error.code, 'VALIDATION_ERROR')

  const incidentResponse = await request(server, '/api/incidents', {
    method: 'POST',
    cookie: aliceCookie,
    body: {
      title: 'Payment errors',
      description: 'Elevated payment failures',
      severity: 'high',
      serviceId,
    },
  })
  assert.equal(incidentResponse.status, 201)
  const incidentId = incidentResponse.body.data.incident._id
  assert.equal(activities[0].action, 'incident.created')

  const incidentUpdate = await request(server, `/api/incidents/${incidentId}`, {
    method: 'PATCH',
    cookie: aliceCookie,
    body: { status: 'resolved', resolutionNotes: 'Provider recovered' },
  })
  assert.equal(incidentUpdate.status, 200)
  assert.equal(incidentUpdate.body.data.incident.status, 'resolved')
  assert.equal(activities[1].action, 'incident.updated')

  const foreignIncident = await request(server, `/api/incidents/${incidentId}`, {
    cookie: bobCookie,
  })
  assert.equal(foreignIncident.status, 404)

  const foreignUpdate = await request(server, `/api/incidents/${incidentId}`, {
    method: 'PATCH',
    cookie: bobCookie,
    body: { status: 'open' },
  })
  assert.equal(foreignUpdate.status, 404)

  const filteredIncidents = await request(
    server,
    `/api/incidents?severity=high&status=resolved&service=${serviceId}`,
    { cookie: aliceCookie },
  )
  assert.equal(filteredIncidents.status, 200)
  assert.equal(filteredIncidents.body.data.incidents.length, 1)

  const activityResponse = await request(server, `/api/activity?incidentId=${incidentId}`, {
    cookie: aliceCookie,
  })
  assert.equal(activityResponse.status, 200)
  assert.equal(activityResponse.body.data.activities.length, 2)

  const foreignActivity = await request(server, `/api/activity?incidentId=${incidentId}`, {
    cookie: bobCookie,
  })
  assert.equal(foreignActivity.status, 404)

  const logout = await request(server, '/api/auth/logout', {
    method: 'POST',
    cookie: aliceCookie,
  })
  assert.equal(logout.status, 200)
  assert.match(logout.setCookie, /opsbeacon_session=;/)
  const revokedSession = await request(server, '/api/auth/me', { cookie: aliceCookie })
  assert.equal(revokedSession.status, 401)
})
