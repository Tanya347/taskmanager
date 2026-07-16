import { Feature, Task, Subtask, Note, Attachment, Link, PropertyDefinition, PropertyValue, DBConfig } from './types';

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
        update(id: string, data: Partial<Feature>): Promise<Feature>;
        delete(id: string): Promise<boolean>;
        deleteMany(ids: string[]): Promise<boolean>;
    };
    tasks: {
        list(featureId?: string): Promise<Task[]>;
        get(id: string): Promise<Task>;
        create(data: Partial<Task>): Promise<Task>;
        update(id: string, data: Partial<Task>): Promise<Task>;
        delete(id: string): Promise<boolean>;
        deleteMany(ids: string[]): Promise<boolean>;
        updateStatus(id: string, status: Task['status']): Promise<Task>;
        reorder(updates: { id: string, position: number }[]): Promise<boolean>;
    };
    subtasks: {
        list(taskId: string): Promise<Subtask[]>;
        create(data: Partial<Subtask>): Promise<Subtask>;
        update(id: string, data: Partial<Subtask>): Promise<Subtask>;
        delete(id: string): Promise<boolean>;
        toggle(id: string): Promise<Subtask>;
    };
    notes: {
        get(entityType: string, entityId: string): Promise<Note | null>;
        save(entityType: string, entityId: string, content: string): Promise<Note>;
    };
    attachments: {
        list(entityType: string, entityId: string): Promise<Attachment[]>;
        add(entityType: string, entityId: string, filePath: string): Promise<Attachment>;
        delete(id: string): Promise<boolean>;
        open(id: string): Promise<void>;
    };
    links: {
        list(entityType: string, entityId: string): Promise<Link[]>;
        create(entityType: string, entityId: string, data: { url: string, title?: string }): Promise<Link>;
        delete(id: string): Promise<boolean>;
        openExternal(url: string): Promise<void>;
    };
    flowcharts: {
        getByDate(date: string): Promise<{ nodes: any[], edges: any[] } | null>;
        save(date: string, nodes: any[], edges: any[]): Promise<boolean>;
        canvas: {
            get(name: string): Promise<{ nodes: any[], edges: any[] } | null>;
            save(name: string, nodes: any[], edges: any[]): Promise<boolean>;
        };
    };
    scratch: {
        list(): Promise<any[]>;
        get(id: string): Promise<any>;
        create(title: string): Promise<any>;
        updateTitle(id: string, title: string): Promise<any>;
        saveContent(id: string, content: string): Promise<any>;
        delete(id: string): Promise<boolean>;
        getScratchPad(): Promise<any>;
    };
    learning: {
        fields: {
            list(): Promise<any[]>;
            get(id: string): Promise<any>;
            create(data: any): Promise<any>;
            update(id: string, data: any): Promise<any>;
            delete(id: string): Promise<boolean>;
        };
        topics: {
            list(fieldId: string): Promise<any[]>;
            create(data: any): Promise<any>;
            update(id: string, data: any): Promise<any>;
            delete(id: string): Promise<boolean>;
        };
        subtopics: {
            list(topicId: string): Promise<any[]>;
            listByField(fieldId: string): Promise<any[]>;
            inProgress(): Promise<any[]>;
            create(data: any): Promise<any>;
            update(id: string, data: any): Promise<any>;
            delete(id: string): Promise<boolean>;
        };
        notes: {
            get(subtopicId: string): Promise<any>;
            save(subtopicId: string, content: string): Promise<any>;
        };
        links: {
            list(subtopicId: string): Promise<any[]>;
            create(subtopicId: string, data: any): Promise<any>;
            delete(id: string): Promise<boolean>;
            openExternal(url: string): Promise<void>;
        };
        attachments: {
            list(subtopicId: string): Promise<any[]>;
            add(subtopicId: string, filePath: string): Promise<any>;
            delete(id: string): Promise<boolean>;
            open(id: string): Promise<void>;
        };
        flowcharts: {
            getByTopic(topicId: string): Promise<any>;
            save(topicId: string, nodes: any[], edges: any[]): Promise<boolean>;
        };
        checklist: {
            list(subtopicId: string): Promise<any[]>;
            create(subtopicId: string, name: string): Promise<any>;
            toggle(id: string): Promise<any>;
            update(id: string, name: string): Promise<any>;
            delete(id: string): Promise<boolean>;
        };
    };
    journal: {
        listDates(): Promise<string[]>;
        listByDate(date: string): Promise<any[]>;
        get(id: string): Promise<any>;
        create(data: any): Promise<any>;
        update(id: string, data: any): Promise<any>;
        delete(id: string): Promise<boolean>;
        search(query: string): Promise<any[]>;
    };
}

declare global {
    interface Window {
        api: ElectronAPI;
    }
}
