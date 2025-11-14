// 전역 변수
let currentTabs = [];
let savedGroups = [];
let selectMode = false;

// 초기화
document.addEventListener('DOMContentLoaded', async () => {
  await loadSavedGroups();
  await loadCurrentTabs();
  renderSavedGroups();
  
  // 이벤트 리스너 등록
  document.getElementById('saveAllBtn').addEventListener('click', saveAllTabs);
  document.getElementById('toggleSelectBtn').addEventListener('click', toggleSelectMode);
  document.getElementById('saveSelectedBtn').addEventListener('click', saveSelectedTabs);
  document.getElementById('clearAllBtn').addEventListener('click', clearAllGroups);
});

// 현재 열린 탭 불러오기
async function loadCurrentTabs() {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  currentTabs = tabs.filter(tab => !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://'));
}

// 저장된 그룹 불러오기
async function loadSavedGroups() {
  const result = await chrome.storage.local.get(['savedGroups']);
  savedGroups = result.savedGroups || [];
}

// 저장된 그룹 저장하기
async function saveSavedGroups() {
  await chrome.storage.local.set({ savedGroups });
}

// 선택 모드 토글
function toggleSelectMode() {
  selectMode = !selectMode;
  const section = document.getElementById('currentTabsSection');
  const btn = document.getElementById('toggleSelectBtn');
  
  if (selectMode) {
    section.classList.remove('hidden');
    btn.textContent = '✖️ 선택 취소';
    btn.style.background = '#9E9E9E';
    renderCurrentTabs();
  } else {
    section.classList.add('hidden');
    btn.innerHTML = '<span>☑️</span> 선택 모드';
    btn.style.background = '';
  }
}

// 현재 탭 목록 렌더링
function renderCurrentTabs() {
  const container = document.getElementById('currentTabsList');
  container.innerHTML = '';
  
  currentTabs.forEach((tab, index) => {
    const tabItem = document.createElement('div');
    tabItem.className = 'tab-item';
    
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.dataset.index = index;
    
    const favicon = document.createElement('img');
    favicon.src = tab.favIconUrl || 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" fill="%23ddd"/></svg>';
    favicon.onerror = () => {
      favicon.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" fill="%23ddd"/></svg>';
    };
    
    const tabInfo = document.createElement('div');
    tabInfo.className = 'tab-info';
    
    const title = document.createElement('div');
    title.className = 'tab-title';
    title.textContent = tab.title || 'Untitled';
    
    const url = document.createElement('div');
    url.className = 'tab-url';
    url.textContent = tab.url;
    
    tabInfo.appendChild(title);
    tabInfo.appendChild(url);
    
    tabItem.appendChild(checkbox);
    tabItem.appendChild(favicon);
    tabItem.appendChild(tabInfo);
    
    container.appendChild(tabItem);
  });
}

// 모든 탭 저장
async function saveAllTabs() {
  if (currentTabs.length === 0) {
    alert('저장할 탭이 없습니다.');
    return;
  }
  
  // 탭 정보 추출
  const tabs = currentTabs.map(tab => ({
    title: tab.title,
    url: tab.url,
    favIconUrl: tab.favIconUrl
  }));
  
  // 도메인별로 그룹화
  const groupedTabs = groupTabsByDomain(tabs);
  
  // 저장된 그룹에 추가
  const timestamp = new Date().toLocaleString('ko-KR');
  
  groupedTabs.forEach(group => {
    savedGroups.unshift({
      id: Date.now() + Math.random(),
      domain: group.domain,
      tabs: group.tabs,
      createdAt: timestamp
    });
  });
  
  await saveSavedGroups();
  
  // 탭 닫기
  const tabIds = currentTabs.map(tab => tab.id);
  await chrome.tabs.remove(tabIds);
  
  // UI 업데이트
  await loadCurrentTabs();
  renderSavedGroups();
  
  // 선택 모드 해제
  if (selectMode) {
    toggleSelectMode();
  }
}

// 선택한 탭만 저장
async function saveSelectedTabs() {
  const checkboxes = document.querySelectorAll('#currentTabsList input[type="checkbox"]:checked');
  
  if (checkboxes.length === 0) {
    alert('저장할 탭을 선택해주세요.');
    return;
  }
  
  const selectedIndices = Array.from(checkboxes).map(cb => parseInt(cb.dataset.index));
  const selectedTabs = selectedIndices.map(index => currentTabs[index]);
  
  // 탭 정보 추출
  const tabs = selectedTabs.map(tab => ({
    title: tab.title,
    url: tab.url,
    favIconUrl: tab.favIconUrl
  }));
  
  // 도메인별로 그룹화
  const groupedTabs = groupTabsByDomain(tabs);
  
  // 저장된 그룹에 추가
  const timestamp = new Date().toLocaleString('ko-KR');
  
  groupedTabs.forEach(group => {
    savedGroups.unshift({
      id: Date.now() + Math.random(),
      domain: group.domain,
      tabs: group.tabs,
      createdAt: timestamp
    });
  });
  
  await saveSavedGroups();
  
  // 선택된 탭 닫기
  const tabIds = selectedTabs.map(tab => tab.id);
  await chrome.tabs.remove(tabIds);
  
  // UI 업데이트
  await loadCurrentTabs();
  renderSavedGroups();
  toggleSelectMode();
}

// 도메인별로 탭 그룹화
function groupTabsByDomain(tabs) {
  const groups = {};
  
  tabs.forEach(tab => {
    try {
      const url = new URL(tab.url);
      const domain = url.hostname;
      
      if (!groups[domain]) {
        groups[domain] = [];
      }
      groups[domain].push(tab);
    } catch (e) {
      // URL 파싱 실패시 기타로 분류
      if (!groups['기타']) {
        groups['기타'] = [];
      }
      groups['기타'].push(tab);
    }
  });
  
  return Object.keys(groups).map(domain => ({
    domain,
    tabs: groups[domain]
  }));
}

// 저장된 그룹 렌더링
function renderSavedGroups() {
  const container = document.getElementById('savedGroupsList');
  const emptyMessage = document.getElementById('emptyMessage');
  
  if (savedGroups.length === 0) {
    container.innerHTML = '';
    emptyMessage.style.display = 'block';
    return;
  }
  
  emptyMessage.style.display = 'none';
  container.innerHTML = '';
  
  savedGroups.forEach((group, groupIndex) => {
    const groupItem = document.createElement('div');
    groupItem.className = 'group-item';
    
    // 그룹 헤더
    const groupHeader = document.createElement('div');
    groupHeader.className = 'group-header';
    
    const groupInfo = document.createElement('div');
    groupInfo.className = 'group-info';
    
    const domainEl = document.createElement('div');
    domainEl.className = 'group-domain';
    domainEl.textContent = group.domain;
    
    const metaEl = document.createElement('div');
    metaEl.className = 'group-meta';
    metaEl.textContent = `${group.tabs.length}개 탭 • ${group.createdAt}`;
    
    groupInfo.appendChild(domainEl);
    groupInfo.appendChild(metaEl);
    
    const groupActions = document.createElement('div');
    groupActions.className = 'group-actions';
    
    const restoreBtn = document.createElement('button');
    restoreBtn.className = 'btn btn-restore';
    restoreBtn.textContent = '모두 복원';
    restoreBtn.onclick = () => restoreGroup(groupIndex);
    
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn btn-delete';
    deleteBtn.textContent = '삭제';
    deleteBtn.onclick = () => deleteGroup(groupIndex);
    
    groupActions.appendChild(restoreBtn);
    groupActions.appendChild(deleteBtn);
    
    groupHeader.appendChild(groupInfo);
    groupHeader.appendChild(groupActions);
    
    // 그룹 탭들
    const groupTabs = document.createElement('div');
    groupTabs.className = 'group-tabs';
    
    group.tabs.forEach((tab, tabIndex) => {
      const tabItem = document.createElement('div');
      tabItem.className = 'saved-tab-item';
      tabItem.onclick = () => restoreTab(groupIndex, tabIndex);
      
      const favicon = document.createElement('img');
      favicon.src = tab.favIconUrl || 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" fill="%23ddd"/></svg>';
      favicon.onerror = () => {
        favicon.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" fill="%23ddd"/></svg>';
      };
      
      const title = document.createElement('div');
      title.className = 'saved-tab-title';
      title.textContent = tab.title || tab.url;
      title.title = tab.url;
      
      tabItem.appendChild(favicon);
      tabItem.appendChild(title);
      groupTabs.appendChild(tabItem);
    });
    
    groupItem.appendChild(groupHeader);
    groupItem.appendChild(groupTabs);
    container.appendChild(groupItem);
  });
}

// 그룹 전체 복원
async function restoreGroup(groupIndex) {
  const group = savedGroups[groupIndex];
  
  for (const tab of group.tabs) {
    await chrome.tabs.create({ url: tab.url, active: false });
  }
  
  // 그룹 삭제
  savedGroups.splice(groupIndex, 1);
  await saveSavedGroups();
  renderSavedGroups();
}

// 개별 탭 복원
async function restoreTab(groupIndex, tabIndex) {
  const tab = savedGroups[groupIndex].tabs[tabIndex];
  await chrome.tabs.create({ url: tab.url });
  
  // 탭 삭제
  savedGroups[groupIndex].tabs.splice(tabIndex, 1);
  
  // 그룹에 탭이 없으면 그룹도 삭제
  if (savedGroups[groupIndex].tabs.length === 0) {
    savedGroups.splice(groupIndex, 1);
  }
  
  await saveSavedGroups();
  renderSavedGroups();
}

// 그룹 삭제
async function deleteGroup(groupIndex) {
  if (confirm('이 그룹을 삭제하시겠습니까?')) {
    savedGroups.splice(groupIndex, 1);
    await saveSavedGroups();
    renderSavedGroups();
  }
}

// 전체 삭제
async function clearAllGroups() {
  if (savedGroups.length === 0) {
    alert('삭제할 그룹이 없습니다.');
    return;
  }
  
  if (confirm('모든 저장된 탭을 삭제하시겠습니까?')) {
    savedGroups = [];
    await saveSavedGroups();
    renderSavedGroups();
  }
}
