# order-fullstack 지식 폴더 (dev-work-loop)

`/dwl:work`가 읽고 쓰는 폴더다. 사람이 직접 고쳐도 된다.

| 위치 | 내용 |
|---|---|
| `dwl.json` | 저장소 명령, 포트, 작업 방식 설정. 바꾸려면 `dwl_init.py config`, `set-repo` |
| `rules.md` | 코딩, 리뷰, 글쓰기 규칙. 리뷰와 구현이 대조 기준으로 쓴다 |
| `docs/` | 요구사항, PRD, 정책 문서. `dwl_init.py add-doc <파일> --feature <기능>`으로 넣는다 |
| `features/<기능>/` | 기능별 누적 지식: `decisions.md`, `pitfalls.md`, `api-contract.md`, `design.md`, `docs.md`(관련 docs 목록) |
| `tasks/<일감>/` | 일감별 진행 기록(`progress.md`)과 결정 목록(`decision-log.md`), 원인 분석(`root-cause.md`), 답글 대기(`pending-replies.md`) |
| `templates/` | PR 설명 등 양식 |

`tasks/`는 진행 중 기록이라 공유할 필요가 없으면 git에서 빼도 된다.
