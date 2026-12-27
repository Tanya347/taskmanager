import { Feature, Task, Subtask, Note, Attachment, Link, PropertyDefinition, PropertyValue, DBConfig, EntityType, JournalDateGroup, StatusDates, Goal, GoalOption, GoalInput, GoalItemType, Reward } from './types';

export interface ElectronAPI {
    config: {
        get(): Promise<{ config: DBConfig, connected: boolean }>;
        save(config: DBConfig): Promise<{ success: boolean, error?: string }>;
        test(config: DBConfig): Promise<{ success: boolean, error?: string }>;
    };
    features: {
        list(category?: string): Promise<Feature[]>;
        get(id: string): Promise<Feature>;
        create(data: Partial<Feature>): Promise<Feature>;
        update(id: string, data: Partial<Feature>): Promise<void>;
        delete(id: string): Promise<void>;
        deleteMany(ids: string[]): Promise<boolean>;
    };
    tasks: {
        list(featureId?: string): Promise<Task[]>;
        get(id: string): Promise<Task>;
        create(data: Partial<Task>): Promise<Task>;
        update(id: string, data: Partial<Task>): Promise<StatusDates>;
        delete(id: string): Promise<void>;
        deleteMany(ids: string[]): Promise<void>;
        updateStatus(id: string, status: string): Promise<StatusDates>;
        reorder(updates: { id: string, position: number }[]): Promise<void>;
    };
    subtasks: {
        list(taskId: string): Promise<Subtask[]>;
        create(data: Partial<Subtask>): Promise<Subtask>;
        update(id: string, data: Partial<Subtask>): Promise<void>;
        delete(id: string): Promise<void>;
        toggle(id: string): Promise<{status: string}>;
    };
    notes: {
        get(entityType: EntityType, entityId: string): Promise<Note | null>;
        save(entityType: EntityType, entityId: string, content: string): Promise<void>;
    };
    attachments: {
        list(entityType: EntityType, entityId: string): Promise<Attachment[]>;
        add(entityType: EntityType, entityId: string): Promise<Attachment | null>;
        delete(id: string): Promise<boolean>;
        open(filePath: string): Promise<void>;
    };
    links: {
        list(entityType: EntityType, entityId: string): Promise<Link[]>;
        create(data: Partial<Link>): Promise<Link>;
        delete(id: string): Promise<void>;
        openExternal(url: string): Promise<void>;
    };
    properties: {
        getDefinitions: (entityType: EntityType) => Promise<PropertyDefinition[]>
        createDefinition: (data: Partial<PropertyDefinition>) => Promise<PropertyDefinition>
        updateDefintion: (id: string, data: Partial<PropertyDefintion>) => Promise<void>
        deleteDefinition: (id: string) => Promise<void>
        getValues: (entityId: string) => Promise<PropertyValue[]>
        setValue: (definitionId: string, entityId: string, value: string) => Promise<void>
    }
    flowcharts: {
        getByDate(date: string): Promise<{ nodes: unknown[], edges: unknown[] } | null>;
        save(date: string, nodes: unknown[], edges: unknown[]): Promise<void>;
        canvas: {
            get(name: string): Promise<{ nodes: unknown[], edges: unknown[] } | null>;
            save(name: string, nodes: unknown[], edges: unknown[]): Promise<boolean>;
        };
    };
    scratch: {
        list(): Promise<{id: string; title: string; update_at: string; created_at: string}[]>;
        get(id: string): Promise<{id: string; title: string; content: string | null} | null>;
        create(title: string): Promise<{id: string; title: string; content: string | null; created_at: string; updated_at: string}>;
        updateTitle(id: string, title: string): Promise<void>;
        saveContent(id: string, content: string): Promise<void>;
        delete(id: string): Promise<void>;
        getScratchPad(): Promise<{id: string; content: string | null}>;
    };
    learning: {
        fields: {
            list(): Promise<any[]>;
            get(id: string): Promise<any>;
            create(data: unknown): Promise<any>;
            update(id: string, data: unknown): Promise<void>;
            delete(id: string): Promise<void>;
        };
        topics: {
            list(fieldId: string): Promise<any[]>;
            create(data: unknown): Promise<any>;
            update(id: string, data: unknown): Promise<void>;
            delete(id: string): Promise<void>;
        };
        subtopics: {
            list(topicId: string): Promise<any[]>;
            listByField(fieldId: string): Promise<any[]>;
            inProgress(): Promise<any[]>;
            create(data: any): Promise<any>;
            update(id: string, data: unknown): Promise<StatusDates>;
            delete(id: string): Promise<void>;
        };
        notes: {
            get(subtopicId: string, entityId: string): Promise<any>;
            save(subtopicId: string, entityId: string, content: string): Promise<void>;
        };
        links: {
            list(entityType: string, entityId: string): Promise<any[]>;
            create(data: unknown): Promise<any>;
            delete(id: string): Promise<void>;
            openExternal(url: string): Promise<void>;
        };
        attachments: {
            list(entityType: string, entityId: string): Promise<any[]>;
            add(entityType: string, filePath: string): Promise<any>;
            delete(id: string): Promise<boolean>;
            open(filePath: string): Promise<void>;
        };
        flowcharts: {
            getByTopic(topicId: string): Promise<{nodes: unknown[]; edges: unknown[]} | null>;
            save(topicId: string, nodes: unknown[], edges: unknown[]): Promise<void>;
        };
        checklist: {
            list(subtopicId: string): Promise<{id: string; subtopic_id: string; name: string; done: number; position: number; created_at: string}[]>;
            create(subtopicId: string, name: string): Promise<{id: string; name: string; done: number}>;
            toggle(id: string): Promise<{done: boolean}>;
            update(id: string, name: string): Promise<void>;
            delete(id: string): Promise<void>;
        };
    };
    goals: {
        list(): Promise<Goal[]>;
        options(): Promise<GoalOption[]>;
        save(data: GoalInput): Promise<void>;
        link(goalId: string, type: GoalItemType, itemId: string, linked: boolean): Promise<void>;
        claim(id: string, claimed: boolean): Promise<void>;
        delete(id: string): Promise<void>;
    };
    rewards: {
        list(): Promise<Reward[]>;
        add(name: string): Promise<void>;
        setDone(id: string, done: boolean): Promise<void>;
        delete(id: string): Promise<void>;
    };
    journal: {
        listDates(): Promise<{date: string; count: number}[]>;
        listByDate(date: string): Promise<any[]>;
        get(id: string): Promise<any>;
        create(data: any): Promise<any>;
        update(id: string, data: any): Promise<void>;
        delete(id: string): Promise<void>;
        search(query: string): Promise<any[]>;
        categories: () => Promise<string[]>
    };
}

declare global {
    interface Window {
        api: ElectronAPI;
    }
}
