import { Board } from "./board";

export function App() {
    const getName = (): string | null => {
        const params = new URLSearchParams(window.location.search)
        
        if (params.has('board')) return params.get('board')

        return null
    }

    return <Board name={getName()} />
}