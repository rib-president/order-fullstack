# deploy 결정

<!-- 제목에 [superseded]가 붙은 항목은 지난 결정이다. 근거로 쓰지 않고 그 항목의 `대체됨:` 줄이 가리키는 항목을 본다. -->

## main의 모든 머지에서 화면을 GitHub 릴리스로 올림
- 일감: release-workflow, 2026-12-24
- 경로: .github/workflows/deploy.yml
- 결정: main의 모든 머지에서 릴리스. 태그 web-<채널>-<실행 번호>, stable만 정식 릴리스, 나머지는 사전 릴리스. 공개되는 것은 client/dist zip과 채널, 커밋 SHA
- 대안: client/가 바뀐 머지만: 서버나 문서만 바꾼 머지에는 배포 실행이 없음
- 이유: user-decision. 모든 머지 커밋에 배포 실행이 있어 확인이 단순함
- 제약: 화면이 그대로인 머지에도 릴리스가 생김. 저장소 변수 RELEASE_CHANNEL이 없으면 배포가 첫 단계에서 실패함
