export type Language = 'm' | 'd' | 'v'
export type Operation = 'inspect' | 'preflight' | 'run' | 'benchmark' | 'workbook'
export type Cell = null | boolean | number | string | {$quionDate:string}
export type Book = Record<string,Cell[][]>
export interface Source {id:string; lang:Language; name:string; code:string; extension:'pq'|'dax'|'bas'|'cls'|'frm'; group?:string; reconstructed?:boolean}
export interface Project {format:'quion-kit'; schemaVersion:1; engineVersion:'kit-1'; id:string; name:string; revision:number; app:Language; docs:Source[]; active:string; sheet:string|null; book:Book; settings:Record<string,unknown>; lineage:unknown[]; original?:string}
export interface Inventory {sourceId:string;revision:number;format:string;parts:{id:string;kind:string;name:string;path:string;status:'found'|'unsupported'|'blocked'|'absent';diagnostics:string[];encoding?:string}[];issues:string[]}
export interface Host {recentFiles:File[];openFile():Promise<File>;saveFile(name:string,blob:Blob):Promise<string>;readDir():Promise<FileSystemHandle[]>;watch():never;checkpoint(blob:Blob):Promise<string>;restore(key:string):Promise<File>;snapshots():Promise<{key:string;time:number;size:number}[]>}
export interface Envelope {protocol:1;requestId:number;projectId:string;revision:number;engine:Language;operation:Operation}
export interface Job<T> extends Envelope {payload:T;budget:{ms:number}}
export type Reply<T> = Envelope & ({type:'progress';message:string}|{type:'done';result:T}|{type:'error';error:{message:string;at?:number;query?:string}})
export interface Options {engine?:Language;operation?:Operation;budget?:{ms:number};onEvent?:(event:Reply<unknown>)=>void;transfer?:Transferable[];signal?:AbortSignal}
export interface Runtime {request<T>(projectId:string,revision:number,payload:unknown,options?:Options):Promise<T>;cancel():void}
export interface Grid {rows:number;cols:number;label:(column:number)=>string;get:(row:number,column:number)=>unknown}
export interface Editor {focus():void;destroy():void;jump(offset:number):void;insert(text:string):void}
