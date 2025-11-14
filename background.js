// 백그라운드 서비스 워커
// 필요한 경우 추가 기능 구현

// 설치 시 초기화
chrome.runtime.onInstalled.addListener(() => {
  console.log('My Tab Manager installed');
});

// 키보드 단축키 등록 (선택사항)
chrome.commands?.onCommand?.addListener((command) => {
  if (command === 'save-all-tabs') {
    // 모든 탭 저장 명령
    chrome.action.openPopup();
  }
});
