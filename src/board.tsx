import { ArrowBigLeft, ArrowBigRight, BrushCleaning, CaseSensitive, CheckCircleIcon, Circle, Eraser, Highlighter, Image as LucideImage, LineDotRightHorizontalIcon, Pen, Redo, Redo2, Square, SquareRadical, Triangle, Undo, Undo2, X, Ellipsis, Maximize2, Save, SaveAll, PlusSquare, Edit, Import } from "lucide-preact";
import { useRef, useState } from "preact/hooks";
import { useEffect } from "preact/hooks";
import { type Tool, type ColorsState, type Page, type HistoryRecord } from "./types";
import { ToastContainer, toast } from "react-toastify";

export function Board({ name } : { name: string | null }) {
  const board = useRef<HTMLCanvasElement>(null)
  const backgroundBoard = useRef<HTMLCanvasElement>(null)
  const sourceImageRef = useRef<HTMLImageElement>(null)
  const lastPoint = useRef<{ x: number, y: number } | null>(null)
  const [selectedTool, setSelectedTool] = useState<Tool>('pen')
  const [colorsState, setColorsState] = useState<ColorsState>({ 'text': '#000000', 'circle': '#000000', 'line': '#000000', 'highlighter': '#FFE066', 'pen': '#000000', 'triangle': '#000000', 'square': '#000000' })
  const [thickness, setThickness] = useState<{ pen: number, eraser: number, line: number, highlighter: number }>({ pen: 4, eraser: 10, line: 4, highlighter: 40 })
  const [initialPoint, setInitialPoint] = useState<{ x: number, y: number }>({ x: 0, y: 0 })
  const [text, setText] = useState<string>('')
  const [showTextModal, setShowTextModal] = useState<boolean>(false)
  const [textStyle, setTextStyle] = useState<{ size: string, font: string }>({ size: '20px', font: 'Arial' })
  const [pages, setPages] = useState<Page[]>([{ i: 1, history: [] }])
  const [lastRedo, setLastRedo] = useState<HistoryRecord[]>([])
  const [currentPage, setCurrentPage] = useState<number>(0)
  const [imageArray, setImageArray] = useState<string[]>([])
  const currentImage = useRef<number>(0)
  const [displayMenu, setDisplayMenu] = useState<boolean>(false)
  const [boardName, setBoardName] = useState<string>(name || 'Untitled board')
  const historyId = useRef<number>(0)

  const colors = [
    // Reds
    "#FFD6D6", "#FFB3B3", "#FF8080", "#FF4D4D", "#FF1A1A",
    "#E60000", "#CC0000", "#990000",

    // Oranges
    "#FFE0CC", "#FFD1A3", "#FFBF80", "#FFAA4D", "#FF9933",
    "#FF8000", "#CC6600", "#994C00",

    // Yellows
    "#FFF7CC", "#FFF0A3", "#FFE680", "#FFE066", "#FFD633",
    "#FFCC00", "#CCA300", "#997A00",

    // Greens
    "#E0FFD6", "#C2F0C2", "#99FF99", "#66FF66", "#33DD33",
    "#1FD11F", "#009900", "#006600",

    // Blues
    "#D6EBFF", "#B3D9FF", "#99CCFF", "#66B2FF", "#3399FF",
    "#1A8CFF", "#0059B3", "#003D80",

    // Purples
    "#EBD6FF", "#D9B3FF", "#C266FF", "#A64DFF", "#8C1AFF",
    "#7300E6", "#5900B3", "#400080",

    // Pinks
    "#FFD6EB", "#FFB3D9", "#FF99CC", "#FF66B2", "#FF3399",
    "#FF1A8C", "#CC0066", "#99004D",

    // Grayscale
    "#FFFFFF", "#E6E6E6", "#CCCCCC",
    "#808080", "#666666", "#333333", "#000000"
  ]
  const fonts = [
    "Arial",
    "Verdana",
    "Trebuchet MS",
    "Georgia",
    "Times New Roman",
    "Courier New",
    "Comic Sans MS"
  ]
  const cursors = {
    text: 'text',
    pen: ''
  }
  const drawImage = () => {
    const ctx = backgroundBoard.current?.getContext("2d")
    if (!ctx || !sourceImageRef.current || !backgroundBoard.current) return

    ctx.drawImage(sourceImageRef.current, backgroundBoard.current.width / 2 - sourceImageRef.current.width / 2, backgroundBoard.current.height / 2 - sourceImageRef.current.height / 2)
    setSelectedTool('pen')
  }
  const redrawBoard = (history: HistoryRecord[]) => {
    const ctx = board.current?.getContext("2d")
    const backgroundCtx = backgroundBoard.current?.getContext("2d")
    const rect = board.current?.getBoundingClientRect()

    if (!ctx || !rect || !board.current || !backgroundCtx || !backgroundBoard.current) return

    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
    backgroundCtx.clearRect(0, 0, window.innerWidth, window.innerHeight)

    for (const element of history) {
      ctx.strokeStyle = element.color
      ctx.lineWidth = element.stroke

      if (element.type === 'pen') {
        ctx.beginPath()

        ctx.lineCap = "round"
        ctx.lineJoin = "round"
        ctx.globalAlpha = 1

        ctx.moveTo(element.initialX, element.initialY)
        ctx.lineTo(element.x, element.y)

        ctx.stroke()
      }

      if (element.type === 'line') {
        ctx.beginPath()
        ctx.moveTo(element.initialX, element.initialY)
        ctx.lineTo(element.x - rect.left, element.y - rect.top)
        ctx.stroke()
      }

      if (element.type === 'highlighter') {
        ctx.beginPath()

        ctx.globalAlpha = 0.20

        ctx.lineCap = "square"
        ctx.lineJoin = "round"

        ctx.moveTo(element.initialX, element.initialY)
        ctx.lineTo(element.x, element.y)

        ctx.stroke()
      }

      if (element.type === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out'

        ctx.beginPath()

        ctx.globalAlpha = 1
        ctx.lineCap = "round"
        ctx.lineJoin = "round"

        ctx.moveTo(element.initialX, element.initialY)
        ctx.lineTo(element.x, element.y)

        ctx.stroke()
        ctx.globalCompositeOperation = 'source-over'
      }

      if (element.type === 'square') {
        ctx.globalAlpha = 1
        ctx.lineCap = "round"
        ctx.lineJoin = "round"
        ctx.fillRect(element.initialX, element.initialY, element.x - element.initialX, element.y - element.initialY)
      }

      if (element.type === 'circle') {
        ctx.beginPath()
        ctx.globalAlpha = 1
        ctx.lineCap = "round"
        ctx.lineJoin = "round"
        const radius = Math.sqrt(
          Math.pow(element.x - element.initialX, 2) +
          Math.pow(element.y - element.initialY, 2)
        )
        ctx.arc(element.x, element.y, radius, 0, Math.PI * 2)
        ctx.fill()
      }

      if (element.type === 'triangle') {
        ctx.beginPath()

        ctx.globalAlpha = 1
        ctx.lineCap = "round"
        ctx.lineJoin = "round"

        ctx.moveTo(element.initialX, element.initialY)

        ctx.lineTo(element.initialX - (element.x - element.initialX), element.y)

        ctx.lineTo(element.x, element.y)

        ctx.closePath()
        ctx.fill()
      }

      if (element.type === 'text') {
        if (!element.text) return

        ctx.font = `${element.size} ${element.font}`
        ctx.fillStyle = element.color
        ctx.fillText(element.text, element.x, element.y)
      }

      if (element.type === 'eraseAll') {
        ctx.beginPath()

        ctx.clearRect(0, 0, board.current.width, board.current.height)
      }

      if (element.type === 'image') {
        if (!sourceImageRef.current || !backgroundBoard.current || element.imageIndex === undefined) continue

        currentImage.current = element.imageIndex
        const img: HTMLImageElement = new Image()

        img.onload = () => {
          if (!backgroundBoard.current) return

          backgroundCtx.drawImage(img, backgroundBoard.current.width / 2 - img.width / 2, backgroundBoard.current.height / 2 - img.height / 2)
        }

        img.src = imageArray[currentImage.current]
      }
    }
  }

  useEffect(() => {
    const fullScreen = async () => {
      if (!board.current || !backgroundBoard.current) return

      for (const canvas of [
        board.current,
        backgroundBoard.current
      ]) {
        const ctx = canvas.getContext("2d")

        if (!ctx) continue

        const ratio = window.devicePixelRatio || 1

        canvas.width = window.innerWidth * ratio
        canvas.height = window.innerHeight * ratio

        canvas.style.width = `${window.innerWidth}px`
        canvas.style.height = `${window.innerHeight}px`

        ctx.setTransform(1, 0, 0, 1, 0, 0)

        ctx.scale(ratio, ratio)
      }

      redrawBoard(pages[currentPage].history)
    }

    window.addEventListener('resize', fullScreen)

    document.addEventListener('fullscreenchange', fullScreen)

    fullScreen()

    return () => {
      window.removeEventListener(
        "resize",
        fullScreen
      )

      document.removeEventListener(
        "fullscreenchange",
        fullScreen
      )
    }
  }, [])

  return (
    <>
      <div id='canvasContainer' className='relative'>
        <canvas
          className='absolute inset-0'
          ref={backgroundBoard}
          id='backgroundBoard'
        />
        <canvas
          className='absolute inset-0'
          id='board'
          ref={board}
          onPointerDown={ev => {
            setDisplayMenu(false)

            const rect = board.current?.getBoundingClientRect()

            if (!rect) return

            const x = ev.clientX - rect.left
            const y = ev.clientY - rect.top

            if (selectedTool === 'image') {
              drawImage()
            }

            if (selectedTool === 'text') {
              setShowTextModal(true)
            }

            historyId.current++

            lastPoint.current = {
              x,
              y
            }

            setInitialPoint({ x, y })
          }}
          onPointerUp={ev => {
            lastPoint.current = null
            const ctx = board.current?.getContext("2d")
            const rect = board.current?.getBoundingClientRect()

            if (selectedTool === 'line') {
              if (!ctx || !rect) return

              ctx.beginPath()
              ctx.moveTo(initialPoint.x, initialPoint.y)
              ctx.lineTo(ev.clientX - rect.left, ev.clientY - rect.top)
              ctx.strokeStyle = colorsState[selectedTool]
              ctx.lineWidth = thickness[selectedTool]
              ctx.stroke()

              setPages(pages => {
                pages[currentPage].history.push({
                  initialX: initialPoint.x,
                  initialY: initialPoint.y,
                  x: ev.clientX,
                  y: ev.clientY,
                  color: colorsState[selectedTool],
                  stroke: thickness[selectedTool],
                  type: 'line',
                  historyId: historyId.current
                })

                return [...pages]
              })
            }
          }}
          onPointerMove={ev => {
            if (ev.buttons !== 1) return

            const rect = board.current?.getBoundingClientRect()

            if (!rect) return

            const x = ev.clientX - rect.left
            const y = ev.clientY - rect.top

            const ctx = board.current?.getContext("2d")

            if (!ctx || !lastPoint.current) return

            if (selectedTool === 'image') {
              ctx.strokeStyle = "white"
              ctx.fillStyle = "white"
            } else if (selectedTool !== 'eraser') {
              ctx.strokeStyle = colorsState[selectedTool]
              ctx.fillStyle = colorsState[selectedTool]
            }

            if (selectedTool === 'pen' ||
              selectedTool === 'eraser' ||
              selectedTool === 'line' || selectedTool === 'highlighter') {
              ctx.lineWidth = thickness[selectedTool]
            } else {
              ctx.lineWidth = 4
            }

            ctx.lineCap = "round"
            ctx.lineJoin = "round"

            if (selectedTool === 'pen') {
              ctx.beginPath()

              ctx.lineCap = "round"
              ctx.lineJoin = "round"
              ctx.globalAlpha = 1

              ctx.moveTo(lastPoint.current.x, lastPoint.current.y)
              ctx.lineTo(x, y)

              ctx.stroke()

              setPages(pages => {
                if (!lastPoint.current) return pages

                pages[currentPage].history.push({
                  initialX: lastPoint.current.x,
                  initialY: lastPoint.current.y,
                  x,
                  y,
                  color: colorsState[selectedTool],
                  stroke: thickness[selectedTool],
                  type: 'pen',
                  historyId: historyId.current
                })

                return [...pages]
              })
            }

            if (selectedTool === 'highlighter') {
              ctx.beginPath()

              ctx.globalAlpha = 0.20

              ctx.lineCap = "square"
              ctx.lineJoin = "round"

              ctx.moveTo(lastPoint.current.x, lastPoint.current.y)
              ctx.lineTo(x, y)

              ctx.stroke()

              setPages(pages => {
                if (!lastPoint.current) return pages

                pages[currentPage].history.push({
                  initialX: lastPoint.current.x,
                  initialY: lastPoint.current.y,
                  x,
                  y,
                  color: colorsState[selectedTool],
                  stroke: thickness[selectedTool],
                  type: 'highlighter',
                  historyId: historyId.current
                })

                return [...pages]
              })
            }

            if (selectedTool === 'eraser') {
              ctx.globalCompositeOperation = 'destination-out'

              ctx.beginPath()

              ctx.globalAlpha = 1
              ctx.lineCap = "round"
              ctx.lineJoin = "round"

              ctx.moveTo(lastPoint.current.x, lastPoint.current.y)
              ctx.lineTo(x, y)

              ctx.stroke()
              ctx.globalCompositeOperation = 'source-over'

              setPages(pages => {
                if (!lastPoint.current) return pages

                pages[currentPage].history.push({
                  initialX: lastPoint.current.x,
                  initialY: lastPoint.current.y,
                  x,
                  y,
                  color: '',
                  stroke: thickness[selectedTool],
                  type: 'eraser',
                  historyId: historyId.current
                })

                return [...pages]
              })
            }

            if (selectedTool === 'square') {
              ctx.globalAlpha = 1
              ctx.lineCap = "round"
              ctx.lineJoin = "round"
              ctx.fillRect(initialPoint.x, initialPoint.y, x - initialPoint.x, y - initialPoint.y)

              setPages(pages => {
                if (!lastPoint.current) return pages

                pages[currentPage].history.push({
                  initialX: initialPoint.x,
                  initialY: initialPoint.y,
                  x,
                  y,
                  color: colorsState[selectedTool],
                  stroke: 0,
                  type: 'square',
                  historyId: historyId.current
                })

                return [...pages]
              })
            }

            if (selectedTool === 'circle') {
              ctx.beginPath()
              ctx.globalAlpha = 1
              ctx.lineCap = "round"
              ctx.lineJoin = "round"
              const radius = Math.sqrt(
                Math.pow(x - initialPoint.x, 2) +
                Math.pow(y - initialPoint.y, 2)
              )
              ctx.arc(x, y, radius, 0, Math.PI * 2)
              ctx.fill()

              setPages(pages => {
                if (!lastPoint.current) return pages

                pages[currentPage].history.push({
                  initialX: initialPoint.x,
                  initialY: initialPoint.y,
                  x,
                  y,
                  color: colorsState[selectedTool],
                  stroke: 0,
                  type: 'circle',
                  historyId: historyId.current
                })

                return [...pages]
              })
            }

            if (selectedTool === 'triangle') {
              ctx.beginPath()

              ctx.globalAlpha = 1
              ctx.lineCap = "round"
              ctx.lineJoin = "round"

              ctx.moveTo(initialPoint.x, initialPoint.y)

              ctx.lineTo(initialPoint.x - (x - initialPoint.x), y)

              ctx.lineTo(x, y)

              ctx.closePath()
              ctx.fill()

              setPages(pages => {
                if (!lastPoint.current) return pages

                pages[currentPage].history.push({
                  initialX: initialPoint.x,
                  initialY: initialPoint.y,
                  x,
                  y,
                  color: colorsState[selectedTool],
                  stroke: 0,
                  type: 'triangle',
                  historyId: historyId.current
                })

                return [...pages]
              })
            }

            lastPoint.current = { x, y }
          }} />
      </div>
      <aside className={`border border-[#66339960] fixed toolbar h-fit w-55 top-10 left-7 rounded-xl flex flex-col items-center p-4`}>
        <div id='navBar'>

        </div>
        <div id='colors' className='h-fit grid grid-cols-7 gap-1'>
          {
            colors.map(color => <button disabled={selectedTool === 'eraser' || selectedTool === 'image'} className={`disabled:opacity-50 border-3 border-transparent w-6 h-6 rounded-sm ${selectedTool === 'eraser' || selectedTool === 'image' ? '' : colorsState[selectedTool] === color ? 'color-selected' : ''}`} style={{ backgroundColor: color }} onClick={() => setColorsState(colorsState => {
              if (selectedTool === 'eraser' || selectedTool === 'image') return colorsState

              return {
                ...colorsState,
                [selectedTool]: color
              }
            })} />)
          }
        </div>
        <div id='thickness' className='flex items-center justify-center pt-4 w-full h-fit'>
          <input type="range" min={1} disabled={!Array.from(['pen', 'eraser', 'line', 'highlighter']).includes(selectedTool)} value={`${selectedTool === 'pen' ||
            selectedTool === 'eraser' ||
            selectedTool === 'line' || selectedTool === 'highlighter' ? thickness[selectedTool] : 0}`} onChange={ev => { setThickness(thickness => { return { ...thickness, [selectedTool]: Number(ev.currentTarget.value) } }); console.log(thickness) }} className={`disabled:opacity-50 w-full slider`} />
        </div>
        <div id='tools' className='grid grid-cols-3 h-fit w-full place-items-center pt-7 gap-4'>
          <button id='pen' className='tool-button' onClick={() => setSelectedTool('pen')}><Pen size={40} stroke-width={1.5} fill={selectedTool === 'pen' ? 'var(--icon-filling)' : 'transparent'} /></button>
          <button id='highlighter' className='tool-button' onClick={() => setSelectedTool('highlighter')}><Highlighter size={40} stroke-width={1.5} fill={selectedTool === 'highlighter' ? 'var(--icon-filling)' : 'transparent'} /></button>
          <button id='eraser' className='tool-button' onClick={() => setSelectedTool('eraser')}><Eraser size={40} stroke-width={1.5} fill={selectedTool === 'eraser' ? 'var(--icon-filling)' : 'transparent'} /></button>
          <button id='square' className='tool-button' onClick={() => setSelectedTool('square')}><Square size={40} stroke-width={1.5} fill={selectedTool === 'square' ? 'var(--icon-filling)' : 'transparent'} /></button>
          <button id='triangle' className='tool-button' onClick={() => setSelectedTool('triangle')}><Triangle size={40} stroke-width={1.5} fill={selectedTool === 'triangle' ? 'var(--icon-filling)' : 'transparent'} /></button>
          <button id='circle' className='tool-button' onClick={() => setSelectedTool('circle')}><Circle size={40} stroke-width={1.5} fill={selectedTool === 'circle' ? 'var(--icon-filling)' : 'transparent'} /></button>
          <button id='image' className='tool-button' onClick={async () => {
            setSelectedTool('image')

            const clipboardContent = await navigator.clipboard.read()
            for (const item of clipboardContent) {
              if (!item.types.includes('image/png') && !item.types.includes('image/jpg') && !item.types.includes('image/jpeg')) {
                toast.error('No image found on clipboard', {
                  icon: <X />
                })

                setSelectedTool('pen')

                return
              }

              if (item.types.includes('image/png')) {
                const img = await item.getType('image/png')
                setImageArray(images => {
                  const newImages = [...images, URL.createObjectURL(img)]
                  currentImage.current = newImages.length - 1
                  return newImages
                })
              }

              if (item.types.includes('image/jpg')) {
                const img = await item.getType('image/jpg')
                setImageArray(images => {
                  const newImages = [...images, URL.createObjectURL(img)]
                  currentImage.current = newImages.length - 1
                  return newImages
                })
              }

              if (item.types.includes('image/jpeg')) {
                const img = await item.getType('image/jpeg')
                setImageArray(images => {
                  const newImages = [...images, URL.createObjectURL(img)]
                  currentImage.current = newImages.length - 1
                  return newImages
                })
              }

              setPages(pages => {
                pages[currentPage].history.push({
                  type: 'image',
                  imageIndex: imageArray.length,
                  x: 0,
                  y: 0,
                  initialX: 0,
                  initialY: 0,
                  color: '',
                  stroke: 0,
                  historyId: historyId.current
                })

                return [...pages]
              })
            }
          }}><LucideImage size={40} stroke-width={1.5} fill={selectedTool === 'image' ? 'var(--icon-filling)' : 'transparent'} /></button>
          <button id='line' className='tool-button' onClick={() => setSelectedTool('line')}><LineDotRightHorizontalIcon size={40} stroke-width={1.5} fill={selectedTool === 'line' ? 'var(--icon-filling)' : 'transparent'} /></button>
          <button id='text' className='tool-button' onClick={() => setSelectedTool('text')}><CaseSensitive size={40} stroke-width={1.5} fill={selectedTool === 'text' ? 'var(--icon-filling)' : 'transparent'} /></button>
        </div>
        <div id='pagination' className='flex items-center justify-between w-full pt-7'>
          <button id='lastPage' className='action-button disabled:cursor-not-allowed disabled:opacity-50' disabled={currentPage <= 0} onClick={() => {
            const newPage = currentPage - 1

            setCurrentPage(newPage)
            redrawBoard(pages[newPage].history)
          }}><ArrowBigLeft size={45} stroke-width={1.5} /></button>
          <button id='eraseAll' className='action-button' onClick={() => {
            const ctx = board.current?.getContext("2d")
            if (!ctx || !board.current) return

            ctx.beginPath()
            ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)

            historyId.current++

            setPages(pages => {
              pages[currentPage].history.push({
                type: 'eraseAll',
                color: '',
                x: 0,
                y: 0,
                initialX: 0,
                initialY: 0,
                stroke: 0,
                historyId: historyId.current
              })

              return [...pages]
            })
          }}><BrushCleaning size={45} stroke-width={1.5} /></button>
          <button id='nextPage' className='action-button' onClick={() => {
            const newPage = currentPage + 1

            setCurrentPage(newPage)

            if (pages[newPage]) {
              redrawBoard(pages[newPage].history)
              return
            }

            const ctx = board.current?.getContext("2d")
            const backgroundCtx = backgroundBoard.current?.getContext("2d")

            if (!ctx || !board.current || !backgroundCtx || !backgroundBoard.current) return

            ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
            backgroundCtx.clearRect(0, 0, window.innerWidth, window.innerHeight)

            setPages(pages => {
              return [...pages, { i: newPage, history: [] }]
            })
          }}><ArrowBigRight size={45} stroke-width={1.5} /></button>
        </div>
      </aside>
      <aside className={`border border-[#66339960] fixed toolbar h-fit w-fit bottom-10 right-7 rounded-xl flex items-center p-2`}>
        <div id='undo-redo' className='flex items-center justify-between w-full gap-4'>
          <button
            id='undo'
            className='action-button disabled:cursor-not-allowed disabled:opacity-50'
            disabled={pages[currentPage].history.length <= 0}
            onClick={() => {
              const lastActionId =
                pages[currentPage].history[
                  pages[currentPage].history.length - 1
                ]?.historyId

              if (lastActionId === undefined) return

              const removedItems = pages[currentPage].history.filter(
                item => item.historyId === lastActionId
              )

              setLastRedo(lastRedo => [
                ...lastRedo,
                ...removedItems
              ])

              setPages(pages => {
                const newPages = [...pages]

                newPages[currentPage] = {
                  ...newPages[currentPage],
                  history: newPages[currentPage].history.filter(
                    item => item.historyId !== lastActionId
                  )
                }

                return newPages
              })

              redrawBoard(
                pages[currentPage].history.filter(
                  item => item.historyId !== lastActionId
                )
              )
            }}
          >
            <Undo2 size={40} stroke-width={1.5} />
          </button>
          <button
            id='redo'
            className='action-button disabled:cursor-not-allowed disabled:opacity-50'
            disabled={lastRedo.length <= 0}
            onClick={() => {
              const lastActionId = lastRedo[lastRedo.length - 1]?.historyId

              if (lastActionId === undefined) return

              const redoItems = lastRedo.filter(
                item => item.historyId === lastActionId
              )

              setPages(pages => {
                const newPages = [...pages]

                newPages[currentPage] = {
                  ...newPages[currentPage],
                  history: [
                    ...newPages[currentPage].history,
                    ...redoItems
                  ]
                }

                return newPages
              })

              setLastRedo(lastRedo =>
                lastRedo.filter(item => item.historyId !== lastActionId)
              )

              redrawBoard([
                ...pages[currentPage].history,
                ...redoItems
              ])
            }}
          >
            <Redo2 size={40} stroke-width={1.5} />
          </button>
        </div>
      </aside>
      <div id='paginationMenuContainer' className='fixed h-fit w-fit top-10 right-7 rounded-xl flex items-center gap-3'>
        <input type="text" className='p-2 text-right border-none active:border-none focus-visible:border-none focus-visible:outline-0 text-xl placeholder:italic focus-visible:placeholder:text-transparent' placeholder='Untitled board' value={boardName === 'Untitled board' ? '' : boardName} onChange={ev => setBoardName(ev.currentTarget.value)} />
        <aside className={`border border-[#66339960] toolbar h-fit w-fit rounded-xl flex items-center p-2`}>
          <span>{`${currentPage + 1}/${pages.length}`}</span>
        </aside>
        <button onClick={() => setDisplayMenu(displayMenu => !displayMenu)} className={`border border-[#66339960] toolbar h-fit w-fit rounded-xl flex items-center p-2 gap-2 hover:scale-120 hover:*:scale-120 *:transition-transform active:scale-80 active:*:scale-80 transition-transform cursor-pointer`}>
          <Ellipsis />
        </button>
      </div>
      <div id='options' className={`fixed ${displayMenu ? 'flex' : 'hidden'} flex-col items-center justify-center gap-1 h-fit toolbar top-25 right-11 rounded-xl border border-[#66339960] w-60 p-1 text-(--action-color)`}>
        <button id='newBoard' onClick={() => {
          setPages(() => {
            setCurrentPage(0)
            redrawBoard([])
            setDisplayMenu(false)
            setBoardName('Untitled board')
            window.location.search = ''

            return [{ history: [], i: 1 }]
          })
        }} className='flex items-center justify-between w-full flex-1 text-lg transition-colors hover:bg-red-400 cursor-pointer p-2 pl-4 pr-4 rounded-xl'><Edit /> New board</button>
        <div className='w-full h-px rounded-full bg-[#66339960]'></div>
        <button id='open' onClick={() => {
          const fileInput = document.createElement('input')
          fileInput.type = 'file'
          fileInput.addEventListener('change', (ev: Event) => {
            const input = ev.target as HTMLInputElement
            if (!input.files) return

            const file = input.files[0]
            const reader = new FileReader()

            reader.onload = e => {
              const content = e.target?.result
              if (!content) return
              const parsedContent = JSON.parse(content as string)
              setPages(() => {
                const filePages = parsedContent.pages as Page[]
                redrawBoard(filePages[currentPage].history)
                return filePages
              })
              setBoardName(parsedContent.boardName as string)
            }

            reader.readAsText(file)
          })
          document.body.appendChild(fileInput)
          fileInput.click()
          setTimeout(() => document.body.removeChild(fileInput), 0)
        }} className='flex items-center justify-between w-full flex-1 text-lg transition-colors hover:bg-blue-400 cursor-pointer p-2 pl-4 pr-4 rounded-xl'><Import /> Open</button>
        <button id='save' onClick={() => {
          const jsonContent = { boardName, pages }
          const fileContent = [JSON.stringify(jsonContent)]
          const file = new File(fileContent, boardName)

          const downloadLink = document.createElement('a')
          downloadLink.href = URL.createObjectURL(file)
          downloadLink.download = boardName + ".sapphire"
          document.body.appendChild(downloadLink)
          downloadLink.click()
          setTimeout(() => { document.body.removeChild(downloadLink); URL.revokeObjectURL(downloadLink.href) }, 0)
        }} className='flex items-center justify-between w-full flex-1 text-lg transition-colors hover:bg-green-400 cursor-pointer p-2 pl-4 pr-4 rounded-xl'><Save /> Save</button>
        <button id='saveAsImage' onClick={() => {
          if (!board.current || !backgroundBoard.current) return

          const exportCanvas = document.createElement('canvas')

          exportCanvas.width = board.current.width
          exportCanvas.height = board.current.height

          const ctx = exportCanvas.getContext('2d')
          if (!ctx) return

          ctx.fillStyle = 'white'
          ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height)
          ctx.drawImage(backgroundBoard.current, 0, 0)
          ctx.drawImage(board.current, 0, 0)

          const imageFile = exportCanvas.toDataURL('image/png')
          const downloadLink = document.createElement('a')

          downloadLink.href = imageFile
          downloadLink.download = boardName + ".png"

          document.body.appendChild(downloadLink)
          downloadLink.click()

          setTimeout(() => document.body.removeChild(downloadLink), 0)
        }} className='flex items-center justify-between w-full flex-1 text-lg transition-colors hover:bg-amber-400 cursor-pointer p-2 pl-4 pr-4 rounded-xl'><LucideImage /> Save as Image</button>
        <div className='w-full h-px rounded-full bg-[#66339960]'></div>
        <button id='close' onClick={() => {
          window.location.pathname = ''
        }} className='flex items-center justify-between w-full flex-1 text-lg transition-colors hover:bg-red-400 cursor-pointer p-2 pl-4 pr-4 rounded-xl'><X /> Close</button>
      </div>
      <img src={imageArray.length <= 0 ? '' : imageArray[currentImage.current]} className='hidden' ref={sourceImageRef} />
      <div className={`fixed inset-0 w-screen h-screen items-center justify-center backdrop-blur-sm ${showTextModal ? 'flex' : 'hidden'}`} onClick={() => setShowTextModal(false)}>
        <div className='border border-[#66339960] bg-[#d5b9f270] w-120 h-fit rounded-xl flex items-center justify-center p-4 gap-4 flex-col' onClick={ev => {
          ev.stopPropagation()
          ev.preventDefault()
        }}>
          <main className='flex items-center justify-center gap-2 flex-1 w-full'>
            <input type="text" value={text} onClick={ev => {
              ev.stopPropagation()
              ev.preventDefault()
            }} onChange={ev => setText(ev.currentTarget.value)} onKeyDown={ev => {
              if (ev.code === 'Enter') {
                const ctx = board.current?.getContext('2d')

                if (!ctx || selectedTool !== 'text') return

                ctx.font = `${textStyle.size} ${textStyle.font}`
                ctx.fillStyle = colorsState[selectedTool]
                ctx.fillText(text, initialPoint.x, initialPoint.y)

                setPages(pages => {
                  if (!lastPoint.current) return pages

                  pages[currentPage].history.push({
                    initialX: 0,
                    initialY: 0,
                    x: initialPoint.x,
                    y: initialPoint.y,
                    color: colorsState[selectedTool],
                    stroke: 0,
                    type: 'text',
                    font: textStyle.font,
                    size: textStyle.size,
                    text,
                    historyId: historyId.current
                  })

                  return [...pages]
                })

                setText('')

                setShowTextModal(false)
              }
            }} className='flex-1 bg-(--icon-filling) pl-3 pr-3 pt-2 pb-2 rounded-lg placeholder:italic outline-none focus:outline-none ring-0 focus:ring-0' placeholder='Text to insert...' />
            <button
              className={`${text.length <= 0 ? 'bg-red-400' : 'bg-green-400'} p-2 rounded-lg cursor-pointer transition-all hover:scale-120 active:scale-80`}
              onClick={() => {
                if (text.length <= 0) setShowTextModal(false)

                const ctx = board.current?.getContext('2d')

                if (!ctx || selectedTool !== 'text') return

                ctx.font = `${textStyle.size} ${textStyle.font}`
                ctx.fillStyle = colorsState[selectedTool]
                ctx.fillText(text, initialPoint.x, initialPoint.y)

                setPages(pages => {
                  if (!lastPoint.current) return pages

                  pages[currentPage].history.push({
                    initialX: 0,
                    initialY: 0,
                    x: initialPoint.x,
                    y: initialPoint.y,
                    color: colorsState[selectedTool],
                    stroke: 0,
                    type: 'text',
                    font: textStyle.font,
                    size: textStyle.size,
                    text,
                    historyId: historyId.current
                  })

                  return [...pages]
                })

                setText('')

                setShowTextModal(false)
              }}
            >{text.length <= 0 ? <X /> : <CheckCircleIcon />}</button>
          </main>
          <div className='flex items-center justify-between w-full flex-1'>
            <select name="fontSize" id="fontSize" value={textStyle.size} onChange={ev => setTextStyle(style => { return { font: style.font, size: ev.currentTarget.value } })}>
              {
                Array.from({ length: 100 }, (_, i) => { return `${i}px` }).map((size, i) => <option key={i} value={size}>{size}</option>)
              }
            </select>
            <select name="font" id="font" value={textStyle.font} onChange={ev => setTextStyle(style => { return { size: style.size, font: ev.currentTarget.value } })}>
              {
                Array.from(fonts).map((font, i) => <option key={i} value={font}>{font}</option>)
              }
            </select>
          </div>
        </div>
      </div>
      <ToastContainer />
    </>
  )
}
