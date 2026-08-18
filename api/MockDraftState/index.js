const { randomUUID } = require('crypto');
const { getMockDraftsContainer } = require('../shared/cosmosClient');

/**
 * CRUD for mock draft sessions so a mock draft can be paused/resumed.
 *  GET    /api/mockdrafts/{id}  -> load a session
 *  POST   /api/mockdrafts       -> create a new session, body = initial state
 *  PUT    /api/mockdrafts/{id}  -> save/update session state (e.g. after each pick)
 *  DELETE /api/mockdrafts/{id}  -> discard a session
 */
module.exports = async function (context, req) {
  const id = context.bindingData.id;
  const container = getMockDraftsContainer();

  try {
    if (req.method === 'GET') {
      if (!id) {
        context.res = { status: 400, body: { error: 'Mock draft id is required' } };
        return;
      }
      const { resource } = await container.item(id, id).read();
      context.res = resource
        ? { status: 200, body: resource }
        : { status: 404, body: { error: 'Mock draft not found' } };
      return;
    }

    if (req.method === 'POST') {
      const newDraft = {
        id: randomUUID(),
        ...req.body,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      const { resource } = await container.items.create(newDraft);
      context.res = { status: 201, body: resource };
      return;
    }

    if (req.method === 'PUT') {
      if (!id) {
        context.res = { status: 400, body: { error: 'Mock draft id is required' } };
        return;
      }
      const updated = { ...req.body, id, updatedAt: new Date().toISOString() };
      const { resource } = await container.items.upsert(updated);
      context.res = { status: 200, body: resource };
      return;
    }

    if (req.method === 'DELETE') {
      if (!id) {
        context.res = { status: 400, body: { error: 'Mock draft id is required' } };
        return;
      }
      await container.item(id, id).delete();
      context.res = { status: 204 };
      return;
    }

    context.res = { status: 405, body: { error: 'Method not allowed' } };
  } catch (error) {
    context.log.error('Error in MockDraftState function:', error);
    context.res = { status: 500, body: { error: 'Failed to process mock draft request', details: error.message } };
  }
};
