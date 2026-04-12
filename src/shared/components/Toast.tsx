import { useEffect, useState } from 'react'
import { CheckCircle } from '@phosphor-icons/react'

interface Props {
  message: string
  visible: boolean
  onHide:  () => void
}

export default function Toast({ message, visible, onHide }: Props) {
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (!visible) { setShow(false); return }
    setShow(true)
    const t = setTimeout(() => { setShow(false); setTimeout(onHide, 250) }, 2200)
    return () => clearTimeout(t)
  }, [visible]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] flex items-center gap-2.5
        bg-[#2D3142] text-white text-sm font-medium px-5 py-3 rounded-xl pointer-events-none
        transition-all duration-250"
      style={{
        opacity:   show ? 1 : 0,
        transform: `translateX(-50%) translateY(${show ? '0' : '8px'})`,
        boxShadow: '0 8px 24px rgba(45,49,66,0.22)',
      }}
    >
      <CheckCircle size={16} weight="fill" className="text-[#81B29A] flex-none" />
      {message}
    </div>
  )
}
