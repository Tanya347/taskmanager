"use strict";
const electron = require("electron");
electron.contextBridge.exposeInMainWorld("api", {
  config: {
    get: () => electron.ipcRenderer.invoke("config:get"),
    save: (config) => electron.ipcRenderer.invoke("config:save", config),
    test: (config) => electron.ipcRenderer.invoke("config:test", config)
  },
  features: {
    list: (category) => electron.ipcRenderer.invoke("features:list", category),
    get: (id) => electron.ipcRenderer.invoke("features:get", id),
    create: (data) => electron.ipcRenderer.invoke("features:create", data),
    update: (id, data) => electron.ipcRenderer.invoke("features:update", id, data),
    delete: (id) => electron.ipcRenderer.invoke("features:delete", id),
    deleteMany: (ids) => electron.ipcRenderer.invoke("features:deleteMany", ids)
  },
  tasks: {
    list: (featureId) => electron.ipcRenderer.invoke("tasks:list", featureId),
    get: (id) => electron.ipcRenderer.invoke("tasks:get", id),
    create: (data) => electron.ipcRenderer.invoke("tasks:create", data),
    update: (id, data) => electron.ipcRenderer.invoke("tasks:update", id, data),
    delete: (id) => electron.ipcRenderer.invoke("tasks:delete", id),
    deleteMany: (ids) => electron.ipcRenderer.invoke("tasks:deleteMany", ids),
    updateStatus: (id, status) => electron.ipcRenderer.invoke("tasks:updateStatus", id, status),
    reorder: (updates) => electron.ipcRenderer.invoke("tasks:reorder", updates)
  },
  subtasks: {
    list: (taskId) => electron.ipcRenderer.invoke("subtasks:list", taskId),
    create: (data) => electron.ipcRenderer.invoke("subtasks:create", data),
    update: (id, data) => electron.ipcRenderer.invoke("subtasks:update", id, data),
    delete: (id) => electron.ipcRenderer.invoke("subtasks:delete", id),
    toggle: (id) => electron.ipcRenderer.invoke("subtasks:toggle", id)
  },
  notes: {
    get: (entityType, entityId) => electron.ipcRenderer.invoke("notes:list", entityType, entityId),
    save: (entityType, entityId, content) => electron.ipcRenderer.invoke("notes:save", entityType, entityId, content)
  },
  attachments: {
    list: (entityType, entityId) => electron.ipcRenderer.invoke("attachments:list", entityType, entityId),
    add: (entityType, entityId) => electron.ipcRenderer.invoke("attachments:add", entityType, entityId),
    delete: (id) => electron.ipcRenderer.invoke("attachments:delete", id),
    open: (filePath) => electron.ipcRenderer.invoke("attachments:open", filePath)
  },
  links: {
    list: (entityType, entityId) => electron.ipcRenderer.invoke("links:list", entityType, entityId),
    create: (data) => electron.ipcRenderer.invoke("links:create", data),
    delete: (id) => electron.ipcRenderer.invoke("links:delete", id),
    openExternal: (url) => electron.ipcRenderer.invoke("links:openExternal", url)
  },
  properties: {
    getDefinitions: (entityType) => electron.ipcRenderer.invoke("properties:getDefinitions", entityType),
    createDefinition: (data) => electron.ipcRenderer.invoke("properties:createDefinition", data),
    updateDefinition: (id, data) => electron.ipcRenderer.invoke("properties:updateDefinition", id, data),
    deleteDefinition: (id) => electron.ipcRenderer.invoke("properties:deleteDefinition", id),
    getValues: (entityId) => electron.ipcRenderer.invoke("properties:getValues", entityId),
    setValue: (definitionId, entityId, value) => electron.ipcRenderer.invoke("properties:setValue", definitionId, entityId, value)
  },
  flowcharts: {
    getByDate: (date) => electron.ipcRenderer.invoke("flowcharts:getByDate", date),
    save: (date, nodes, edges) => electron.ipcRenderer.invoke("flowcharts:save", date, nodes, edges),
    canvas: {
      get: (name) => electron.ipcRenderer.invoke("flowcharts:canvas:get", name),
      save: (name, nodes, edges) => electron.ipcRenderer.invoke("flowcharts:canvas:save", name, nodes, edges)
    }
  },
  scratch: {
    list: () => electron.ipcRenderer.invoke("scratch:list"),
    get: (id) => electron.ipcRenderer.invoke("scratch:get", id),
    create: (data) => electron.ipcRenderer.invoke("scratch:create", data),
    updateTitle: (id, title) => electron.ipcRenderer.invoke("scratch:updateTitle", id, title),
    saveContent: (id, content) => electron.ipcRenderer.invoke("scratch:saveContent", id, content),
    delete: (id) => electron.ipcRenderer.invoke("scratch:delete", id),
    getScratchPad: () => electron.ipcRenderer.invoke("scratch:getScratchPad")
  },
  learning: {
    fields: {
      list: () => electron.ipcRenderer.invoke("learning:fields:list"),
      get: (id) => electron.ipcRenderer.invoke("learning:fields:get", id),
      create: (data) => electron.ipcRenderer.invoke("learning:fields:create", data),
      update: (id, data) => electron.ipcRenderer.invoke("learning:fields:update", id, data),
      delete: (id) => electron.ipcRenderer.invoke("learning:fields:delete", id)
    },
    topics: {
      list: (fieldId) => electron.ipcRenderer.invoke("learning:topics:list", fieldId),
      create: (data) => electron.ipcRenderer.invoke("learning:topics:create", data),
      update: (id, data) => electron.ipcRenderer.invoke("learning:topics:update", id, data),
      delete: (id) => electron.ipcRenderer.invoke("learning:topics:delete", id)
    },
    subtopics: {
      list: (topicId) => electron.ipcRenderer.invoke("learning:subtopics:list", topicId),
      listByField: (fieldId) => electron.ipcRenderer.invoke("learning:subtopics:listByField", fieldId),
      inProgress: () => electron.ipcRenderer.invoke("learning:subtopics:inProgress"),
      create: (data) => electron.ipcRenderer.invoke("learning:subtopics:create", data),
      update: (id, data) => electron.ipcRenderer.invoke("learning:subtopics:update", id, data),
      delete: (id) => electron.ipcRenderer.invoke("learning:subtopics:delete", id)
    },
    notes: {
      get: (entityType, entityId) => electron.ipcRenderer.invoke("learning:notes:list", entityType, entityId),
      save: (entityType, entityId, content) => electron.ipcRenderer.invoke("learning:notes:save", entityType, entityId, content)
    },
    attachments: {
      list: (entityType, entityId) => electron.ipcRenderer.invoke("learning:attachments:list", entityType, entityId),
      add: (entityType, entityId) => electron.ipcRenderer.invoke("learning:attachments:add", entityType, entityId),
      delete: (id) => electron.ipcRenderer.invoke("learning:attachments:delete", id),
      open: (filePath) => electron.ipcRenderer.invoke("learning:attachments:open", filePath)
    },
    links: {
      list: (entityType, entityId) => electron.ipcRenderer.invoke("learning:links:list", entityType, entityId),
      create: (data) => electron.ipcRenderer.invoke("learning:links:create", data),
      delete: (id) => electron.ipcRenderer.invoke("learning:links:delete", id),
      openExternal: (url) => electron.ipcRenderer.invoke("learning:links:openExternal", url)
    },
    flowcharts: {
      getByTopic: (topicId) => electron.ipcRenderer.invoke("learning:flowcharts:getByTopic", topicId),
      save: (topicId, nodes, edges) => electron.ipcRenderer.invoke("learning:flowcharts:save", topicId, nodes, edges)
    },
    checklist: {
      list: (subTopicId) => electron.ipcRenderer.invoke("learning:checklist:list", subTopicId),
      create: (subtopicId, name) => electron.ipcRenderer.invoke("learning:checklist:create", subtopicId, name),
      toggle: (id) => electron.ipcRenderer.invoke("learning:checklist:toggle", id),
      update: (id, name) => electron.ipcRenderer.invoke("learning:checklist:update", id, name),
      delete: (id) => electron.ipcRenderer.invoke("learning:checklist:delete", id)
    }
  },
  goals: {
    list: () => electron.ipcRenderer.invoke("goals:list"),
    options: () => electron.ipcRenderer.invoke("goals:options"),
    save: (data) => electron.ipcRenderer.invoke("goals:save", data),
    link: (goalId, type, itemId, linked) => electron.ipcRenderer.invoke("goals:link", goalId, type, itemId, linked),
    claim: (id, claimed) => electron.ipcRenderer.invoke("goals:claim", id, claimed),
    delete: (id) => electron.ipcRenderer.invoke("goals:delete", id)
  },
  rewards: {
    list: () => electron.ipcRenderer.invoke("rewards:list"),
    add: (name, url) => electron.ipcRenderer.invoke("rewards:add", name, url),
    setDone: (id, done) => electron.ipcRenderer.invoke("rewards:setDone", id, done),
    delete: (id) => electron.ipcRenderer.invoke("rewards:delete", id)
  },
  journal: {
    listDates: () => electron.ipcRenderer.invoke("journal:listDates"),
    listByDate: (date) => electron.ipcRenderer.invoke("journal:listByDate", date),
    get: (id) => electron.ipcRenderer.invoke("journal:get", id),
    create: (data) => electron.ipcRenderer.invoke("journal:create", data),
    update: (id, data) => electron.ipcRenderer.invoke("journal:update", id, data),
    delete: (id) => electron.ipcRenderer.invoke("journal:delete", id),
    search: (query) => electron.ipcRenderer.invoke("journal:search", query),
    categories: () => electron.ipcRenderer.invoke("journal:categories")
  }
});
