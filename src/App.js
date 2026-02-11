import React, { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [artist, setArtist] = useState("sh");
  const [messages, setMessages] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState("chat");

  useEffect(() => {
    fetch(`/assets/data/${artist}_data.json`)
      .then(res => res.json())
      .then(data => setMessages(data))
      .catch(err => console.log("로드 중..."));
  }, [artist]);

  const filtered = messages.filter(m => m.content.includes(searchTerm));

  const formatDateHeader = (dateStr) => {
    const date = new Date(dateStr.split(' ')[0]);
    return date.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
  };

  return (
    <div className={`app-container ${artist}`}>
      <header className="header">
        <div className="artist-selector">
          <button className={artist === 'sh' ? 'active' : ''} onClick={() => setArtist('sh')}>이승협</button>
          <button className={artist === 'hs' ? 'active' : ''} onClick={() => setArtist('hs')}>유회승</button>
        </div>
        <div className="header-main">
          <h1>{artist === 'sh' ? '이승협' : '유말랑'}</h1>
          <button className="mode-btn" onClick={() => setViewMode(viewMode === 'chat' ? 'gallery' : 'chat')}>
            {viewMode === 'chat' ? '갤러리' : '채팅'}
          </button>
        </div>
        <input className="search-bar" placeholder="메시지 검색..." onChange={e => setSearchTerm(e.target.value)} />
      </header>

      <main className={viewMode === 'chat' ? 'chat-list' : 'gallery-grid'}>
        {filtered.map((msg, i) => {
          const isVoice = msg.content.includes("(음성)") || msg.content.includes("(음성 메시지)") || msg.type === 'audio';
          const currentDate = msg.date.split(' ')[0];
          const prevDate = i > 0 ? filtered[i - 1].date.split(' ')[0] : null;
          const showDivider = currentDate !== prevDate;

          return (
            <React.Fragment key={i}>
              {viewMode === 'chat' && showDivider && (
                <div className="date-divider"><span>{formatDateHeader(msg.date)}</span></div>
              )}

              {viewMode === 'chat' ? (
                <div className="message-row">
                  <div className="profile-area"><img src={`/assets/${artist}_profile.jpg`} alt="" /></div>
                  <div className="content-area">
                    <span className="sender-name">{msg.sender}</span>
                    <div className="bubble-row">
                      {isVoice && msg.fileName ? (
                        <div className="voice-transparent">
                          <audio controls>
                            <source src={`/assets/videos/${msg.fileName}`} type="video/mp4" />
                            <source src={`/assets/audios/${msg.fileName}`} />
                          </audio>
                        </div>
                      ) : msg.type === 'image' && msg.fileName ? (
                        <div className="media-transparent"><img src={`/assets/images/${msg.fileName}`} alt="" /></div>
                      ) : msg.type === 'video' && msg.fileName ? (
                        <div className="media-transparent"><video src={`/assets/videos/${msg.fileName}`} controls /></div>
                      ) : (
                        <div className="bubble text">{msg.content}</div>
                      )}
                      <span className="time-tag">{msg.date.split(' ')[1]}</span>
                    </div>
                  </div>
                </div>
              ) : (
                (msg.type === 'image' || msg.type === 'video') && msg.fileName && (
                  <div className="gallery-item">
                    {msg.type === 'image' 
                      ? <img src={`/assets/images/${msg.fileName}`} alt="" />
                      : <video src={`/assets/videos/${msg.fileName}`} />}
                  </div>
                )
              )}
            </React.Fragment>
          );
        })}
      </main>
    </div>
  );
}

export default App;