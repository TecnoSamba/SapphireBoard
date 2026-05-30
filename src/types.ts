export type Tool = 
'pen' 
| 'eraser' 
| 'line' 
| 'square' 
| 'triangle' 
| 'circle' 
| 'image' 
| 'highlighter' 
| 'text'

export interface ColorsState {
    'pen': string,
    'line': string,
    'square': string,
    'triangle': string,
    'circle': string,
    'highlighter': string,
    'text': string
}

export interface HistoryRecord {
    type: Tool | 'eraseAll',
    historyId: number
    initialX: number,
    initialY: number,
    x: number,
    y: number,
    color: string,
    stroke: number,
    imageIndex?: number,
    text?: string,
    font?: string,
    size?: string
}

export interface Page {
    i: number,
    history: HistoryRecord[]
}