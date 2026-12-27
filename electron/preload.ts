import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld('api', {
    config: {
        get: () => ipcRenderer.invoke('config:get'),
        save: (config: unknown) => ipcRenderer.invoke('config:save', config),
        test: (config: unknown) => ipcRenderer.invoke('config:test', config),
    },
    features: {
        list: (category?: string) => ipcRenderer.invoke('features:list', category),
        get: (id: string) => ipcRenderer.invoke('features:get', id),
        create: (data: unknown) => ipcRenderer.invoke('features:create', data),
        update: (id: string, data: unknown) => ipcRenderer.invoke('features:update', id, data),
        delete: (id: string) => ipcRenderer.invoke('features:delete', id),
        deleteMany: (ids: string[]) => ipcRenderer.invoke('features:deleteMany', ids),
    },
    tasks: {
        list: (featureId?: string) => ipcRenderer.invoke('tasks:list', featureId),
        get: (id: string) => ipcRenderer.invoke('tasks:get', id),
        create: (data: unknown) => ipcRenderer.invoke('tasks:create', data),
        update: (id: string, data: unknown) => ipcRenderer.invoke('tasks:update', id, data),
        delete: (id: string) => ipcRenderer.invoke('tasks:delete', id),
        deleteMany: (ids: string[]) => ipcRenderer.invoke('tasks:deleteMany', ids),
        updateStatus: (id: string, status: string) => ipcRenderer.invoke('tasks:updateStatus', id, status),
        reorder: (updates: unknown) => ipcRenderer.invoke('tasks:reorder', updates),
    },
    subtasks: {
        list: (taskId?: string) => ipcRenderer.invoke('subtasks:list', taskId),
        create: (data: unknown) => ipcRenderer.invoke('subtasks:create', data),
        update: (id: string, data: unknown) => ipcRenderer.invoke('subtasks:update', id, data),
        delete: (id: string) => ipcRenderer.invoke('subtasks:delete', id),
        toggle: (id: string) => ipcRenderer.invoke('subtasks:toggle', id),
    },
    notes: {
        get: (entityType: string, entityId: string) => ipcRenderer.invoke('notes:list', entityType, entityId),
        save: (entityType: string, entityId: string, content: string) => ipcRenderer.invoke('notes:save', entityType, entityId, content)
    },
    attachments: {
        list: (entityType: string, entityId: string) => ipcRenderer.invoke('attachments:list', entityType, entityId),
        add: (entityType: string, entityId: string) => ipcRenderer.invoke('attachments:add', entityType, entityId),
        delete: (id: string) => ipcRenderer.invoke('attachments:delete', id),
        open: (filePath: string) => ipcRenderer.invoke('attachments:open', filePath)
    },
    links: {
        list: (entityType: string, entityId: string) => ipcRenderer.invoke('links:list', entityType, entityId),
        create: (data: unknown) => ipcRenderer.invoke('links:create', data),
        delete: (id: string) => ipcRenderer.invoke('links:delete', id),
        openExternal: (url: string) => ipcRenderer.invoke('links:openExternal', url)
    },
    properties: {
        getDefinitions: (entityType: string) => ipcRenderer.invoke('properties:getDefinitions', entityType),
        createDefinition: (data: unknown) => ipcRenderer.invoke('properties:createDefinition', data),
        updateDefinition: (id: string, data: unknown) => ipcRenderer.invoke('properties:updateDefinition', id, data),
        deleteDefinition: (id: string) => ipcRenderer.invoke('properties:deleteDefinition', id),
        getValues: (entityId: string) => ipcRenderer.invoke('properties:getValues', entityId),
        setValue: (definitionId: string, entityId: string, value: string) => ipcRenderer.invoke('properties:setValue', definitionId, entityId, value),
    },
    flowcharts: {
        getByDate: (date: string) => ipcRenderer.invoke('flowcharts:getByDate', date),
        save: (date: string, nodes: unknown[], edges: unknown[]) => ipcRenderer.invoke('flowcharts:save', date, nodes, edges),
        canvas: {
            get: (name: string) => ipcRenderer.invoke('flowcharts:canvas:get', name),
            save: (name: string, nodes: unknown[], edges: unknown[]) =>
                ipcRenderer.invoke('flowcharts:canvas:save', name, nodes, edges)
        }
    },
    scratch: {
        list: () => ipcRenderer.invoke('scratch:list'),
        get: (id: string) => ipcRenderer.invoke('scratch:get', id),
        create: (data: unknown) => ipcRenderer.invoke('scratch:create', data),
        updateTitle: (id: string, title: unknown) => ipcRenderer.invoke('scratch:updateTitle', id, title),
        saveContent: (id: string, content: string) => ipcRenderer.invoke('scratch:saveContent', id, content),
        delete: (id: string) => ipcRenderer.invoke('scratch:delete', id),
        getScratchPad: () => ipcRenderer.invoke('scratch:getScratchPad')
    },
    learning: {
        fields: {
            list: () => ipcRenderer.invoke('learning:fields:list'),
            get: (id: string) => ipcRenderer.invoke('learning:fields:get', id),
            create: (data: unknown) => ipcRenderer.invoke('learning:fields:create', data),
            update: (id: string, data: unknown) => ipcRenderer.invoke('learning:fields:update', id, data),
            delete: (id: string) => ipcRenderer.invoke('learning:fields:delete', id),
        },
        topics: {
            list: (fieldId: string) => ipcRenderer.invoke('learning:topics:list', fieldId),
            create: (data: unknown) => ipcRenderer.invoke('learning:topics:create', data),
            update: (id: string, data: unknown) => ipcRenderer.invoke('learning:topics:update', id, data),
            delete: (id: string) => ipcRenderer.invoke('learning:topics:delete', id),
        },
        subtopics: {
            list: (topicId: string) => ipcRenderer.invoke('learning:subtopics:list', topicId),
            listByField: (fieldId: string) => ipcRenderer.invoke('learning:subtopics:listByField', fieldId),
            inProgress: () => ipcRenderer.invoke('learning:subtopics:inProgress'),
            create: (data: unknown) => ipcRenderer.invoke('learning:subtopics:create', data),
            update: (id: string, data: unknown) => ipcRenderer.invoke('learning:subtopics:update', id, data),
            delete: (id: string) => ipcRenderer.invoke('learning:subtopics:delete', id),
        },
        notes: {
            get: (entityType: string, entityId: string) => ipcRenderer.invoke('learning:notes:list', entityType, entityId),
            save: (entityType: string, entityId: string, content: string) => ipcRenderer.invoke('learning:notes:save', entityType, entityId, content)
        },
        attachments: {
            list: (entityType: string, entityId: string) => ipcRenderer.invoke('learning:attachments:list', entityType, entityId),
            add: (entityType: string, entityId: string) => ipcRenderer.invoke('learning:attachments:add', entityType, entityId),
            delete: (id: string) => ipcRenderer.invoke('learning:attachments:delete', id),
            open: (filePath: string) => ipcRenderer.invoke('learning:attachments:open', filePath)
        },
        links: {
            list: (entityType: string, entityId: string) => ipcRenderer.invoke('learning:links:list', entityType, entityId),
            create: (data: unknown) => ipcRenderer.invoke('learning:links:create', data),
            delete: (id: string) => ipcRenderer.invoke('learning:links:delete', id),
            openExternal: (url: string) => ipcRenderer.invoke('learning:links:openExternal', url)
        },
        flowcharts: {
            getByTopic: (topicId: string) => ipcRenderer.invoke('learning:flowcharts:getByTopic', topicId),
            save: (topicId: string, nodes: unknown[], edges: unknown[]) => ipcRenderer.invoke('learning:flowcharts:save', topicId, nodes, edges)
        },
        checklist: {
            list: (subTopicId: string) => ipcRenderer.invoke('learning:checklist:list', subTopicId),
            create: (subtopicId: string, name: string) => ipcRenderer.invoke('learning:checklist:create', subtopicId, name),
            toggle: (id: string) => ipcRenderer.invoke('learning:checklist:toggle', id),
            update: (id: string, name: string) => ipcRenderer.invoke('learning:checklist:update', id, name),
            delete: (id: string) => ipcRenderer.invoke('learning:checklist:delete', id)
        }
    },
    goals: {
        list: () => ipcRenderer.invoke('goals:list'),
        options: () => ipcRenderer.invoke('goals:options'),
        save: (data: unknown) => ipcRenderer.invoke('goals:save', data),
        link: (goalId: string, type: string, itemId: string, linked: boolean) => ipcRenderer.invoke('goals:link', goalId, type, itemId, linked),
        claim: (id: string, claimed: boolean) => ipcRenderer.invoke('goals:claim', id, claimed),
        delete: (id: string) => ipcRenderer.invoke('goals:delete', id),
    },
    rewards: {
        list: () => ipcRenderer.invoke('rewards:list'),
        add: (name: string) => ipcRenderer.invoke('rewards:add', name),
        setDone: (id: string, done: boolean) => ipcRenderer.invoke('rewards:setDone', id, done),
        delete: (id: string) => ipcRenderer.invoke('rewards:delete', id),
    },
    journal: {
        listDates: () => ipcRenderer.invoke('journal:listDates'),
        listByDate: (date:string) => ipcRenderer.invoke('journal:listByDate', date),
        get: (id: string) => ipcRenderer.invoke('journal:get', id),
        create: (data: unknown) => ipcRenderer.invoke('journal:create',data),
        update: (id: string, data: unknown) => ipcRenderer.invoke('journal:update', id, data),
        delete: (id: string) => ipcRenderer.invoke('journal:delete', id),
        search: (query: string) => ipcRenderer.invoke('journal:search', query),
        categories: () => ipcRenderer.invoke('journal:categories')
    }
})