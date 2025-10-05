import type { PlasmoCSConfig } from "plasmo"
import { useState, useEffect, useCallback } from "react"

export const config: PlasmoCSConfig = {
  matches: ["<all_urls>"],
  all_frames: false
}

// 录制工具栏组件
function RecordingToolbar() {
  const [isRecording, setIsRecording] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null)
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null)
  const [recordedChunks, setRecordedChunks] = useState<Blob[]>([])

  // 格式化时间显示
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  // 检测支持的MIME类型，优先选择支持更好进度条拖动的格式
  const getSupportedMimeType = () => {
    const types = [
      'video/mp4;codecs=h264', // MP4格式通常有更好的进度条支持
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ]
    
    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) {
        console.log('使用录制格式:', type)
        return type
      }
    }
    return 'video/webm' // 默认回退
  }

  // 开始录制
  const startRecording = async () => {
    try {
      // 获取当前标签页的媒体流，使用更好的录制配置
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          frameRate: 30, // 设置帧率
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: true
      })

      const mimeType = getSupportedMimeType()
      const recorder = new MediaRecorder(stream, {
        mimeType: mimeType,
        videoBitsPerSecond: 2500000, // 设置视频比特率
        audioBitsPerSecond: 128000  // 设置音频比特率
      })

      const chunks: Blob[] = []
      
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data)
        }
      }

      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: mimeType })
        
        // 如果录制时间很短，添加一个小的延迟来确保数据完整性
        if (chunks.length > 0) {
          setTimeout(() => {
            downloadVideo(blob, mimeType)
          }, 100)
        } else {
          downloadVideo(blob, mimeType)
        }
        
        setRecordedChunks([])
      }

      // 使用更短的时间间隔来确保关键帧
      recorder.start(100) // 每100ms收集一次数据，确保关键帧
      setMediaRecorder(recorder)
      setMediaStream(stream)
      setIsRecording(true)
      setRecordingTime(0)

      // 监听流结束事件
      stream.getVideoTracks()[0].onended = () => {
        stopRecording()
      }

    } catch (error) {
      console.error("开始录制失败:", error)
    }
  }

  // 停止录制
  const stopRecording = useCallback(() => {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.stop()
    }
    
    if (mediaStream) {
      mediaStream.getTracks().forEach(track => track.stop())
      setMediaStream(null)
    }
    
    setMediaRecorder(null)
    setIsRecording(false)
  }, [mediaRecorder, mediaStream])

  // 下载视频
  const downloadVideo = (blob: Blob, mimeType: string) => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    
    // 根据MIME类型确定文件扩展名
    const extension = mimeType.includes('mp4') ? 'mp4' : 'webm'
    a.download = `screen-recording-${new Date().getTime()}.${extension}`
    
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  // 录制时间计时器
  useEffect(() => {
    let interval: NodeJS.Timeout
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingTime(prev => prev + 1)
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [isRecording])

  // 监听来自popup的消息
  useEffect(() => {
    const handleMessage = (message: any) => {
      if (message.action === "startRecording") {
        startRecording()
      } else if (message.action === "stopRecording") {
        stopRecording()
      }
    }

    chrome.runtime.onMessage.addListener(handleMessage)
    return () => chrome.runtime.onMessage.removeListener(handleMessage)
  }, [stopRecording])

  if (!isRecording) return null

  return (
    <div
      style={{
        position: "fixed",
        top: "20px",
        right: "20px",
        backgroundColor: "rgba(0, 0, 0, 0.8)",
        color: "white",
        padding: "12px 16px",
        borderRadius: "8px",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        gap: "12px",
        fontFamily: "Arial, sans-serif",
        fontSize: "14px",
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.3)"
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <div
          style={{
            width: "8px",
            height: "8px",
            backgroundColor: "#ff4444",
            borderRadius: "50%",
            animation: "pulse 1.5s infinite"
          }}
        />
        <span>录制中</span>
        <span style={{ fontWeight: "bold" }}>{formatTime(recordingTime)}</span>
      </div>
      
      <button
        onClick={stopRecording}
        style={{
          backgroundColor: "#ff4444",
          color: "white",
          border: "none",
          padding: "6px 12px",
          borderRadius: "4px",
          cursor: "pointer",
          fontSize: "12px"
        }}
      >
        停止
      </button>

      <style>
        {`
          @keyframes pulse {
            0% { opacity: 1; }
            50% { opacity: 0.5; }
            100% { opacity: 1; }
          }
        `}
      </style>
    </div>
  )
}

export default RecordingToolbar
