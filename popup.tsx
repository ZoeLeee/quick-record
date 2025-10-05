import { useState } from "react"

function IndexPopup() {
  const [isRecording, setIsRecording] = useState(false)

  const startRecording = async () => {
    try {
      // 获取当前活动标签页
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
      
      // 向content script发送开始录制消息
      await chrome.tabs.sendMessage(tab.id!, { action: "startRecording" })
      
      setIsRecording(true)
    } catch (error) {
      console.error("开始录制失败:", error)
    }
  }

  const stopRecording = async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
      
      // 向content script发送停止录制消息
      await chrome.tabs.sendMessage(tab.id!, { action: "stopRecording" })
      
      setIsRecording(false)
    } catch (error) {
      console.error("停止录制失败:", error)
    }
  }

  return (
    <div
      style={{
        padding: 16,
        width: 300,
        minHeight: 200
      }}>
      <h2 style={{ marginBottom: 20, textAlign: "center" }}>
        屏幕录制插件
      </h2>
      
      <div style={{ textAlign: "center" }}>
        {!isRecording ? (
          <button
            onClick={startRecording}
            style={{
              backgroundColor: "#ff4444",
              color: "white",
              border: "none",
              padding: "12px 24px",
              borderRadius: "6px",
              fontSize: "16px",
              cursor: "pointer",
              width: "100%"
            }}
          >
            🎥 开始录制
          </button>
        ) : (
          <button
            onClick={stopRecording}
            style={{
              backgroundColor: "#666",
              color: "white",
              border: "none",
              padding: "12px 24px",
              borderRadius: "6px",
              fontSize: "16px",
              cursor: "pointer",
              width: "100%"
            }}
          >
            ⏹️ 停止录制
          </button>
        )}
      </div>
      
      <div style={{ marginTop: 16, fontSize: "14px", color: "#666", textAlign: "center" }}>
        {isRecording ? "正在录制当前标签页..." : "点击开始录制当前标签页"}
      </div>
    </div>
  )
}

export default IndexPopup
