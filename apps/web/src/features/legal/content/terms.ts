// 담당 E · docs/legal/submission/terms.md에서 생성. 원문 변경 후 apps/web/scripts/legal-convert.mjs 실행.
import type { LegalDocument } from '../components/LegalPage';

export const termsDocument: LegalDocument = {
  title: '길냥 이용약관',
  effectiveDate: '2027-01-27',
  effectiveDateText: '2027년 1월 27일',
  introduction: [],
  sections: [
    {
      id: 'terms-chapter-1',
      heading: '제1장 총칙',
      blocks: [],
      subsections: [
        {
          id: 'terms-article-1',
          heading: '제1조 (목적)',
          blocks: [
            {
              type: 'paragraph',
              content: [
                '이 약관은 길냥 팀(대표 이승현, 이하 \'제공자\')이 제공하는 길고양이 기록 · 돌봄 서비스 「길냥」(이하 "서비스")의 이용과 관련하여 제공자와 이용자 사이의 권리, 의무, 책임 사항과 그 밖에 필요한 사항을 정합니다.',
              ],
            },
          ],
        },
        {
          id: 'terms-article-2',
          heading: '제2조 (정의)',
          blocks: [
            {
              type: 'paragraph',
              content: ['이 약관에서 쓰는 용어의 뜻은 다음과 같습니다.'],
            },
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '"이용자"란 이 약관에 따라 서비스를 이용하는 회원과 비회원을 말합니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '"회원"이란 카카오 또는 네이버 계정으로 로그인하여 이 약관에 동의하고 서비스 이용 계약을 맺은 사람을 말합니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '"비회원"이란 로그인하지 않고 홈 지도, 고양이 상세, 약관 등 공개된 화면을 보는 사람을 말합니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: ['"집사"란 가입한 모든 회원의 기본 등급을 말합니다.'],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '"수호집사"란 제9조에 따라 승급하여 밥자리, 돌봄 일지, 급식 SOS 등 돌봄 기능을 쓸 수 있는 회원을 말합니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '"냥이 카드"란 회원이 고양이 사진을 올려 만든 도감 카드를 말합니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: ['"밥자리"란 수호집사가 등록한 길고양이 급식 장소를 말합니다.'],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '"급식 SOS"란 수호집사가 자신이 급식하기 어려운 날 주변 수호집사에게 대신 급식을 부탁하는 기능을 말합니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '"활동 동네"란 수호집사가 고른 행정동(최대 2곳)을 말하며, 각 동네 중심에서 반경 3km가 돌봄 기능의 범위가 됩니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '"게시물"이란 회원이 서비스에 올린 사진, 글, 냥이 카드, 밥자리 정보, 돌봄 기록과 메모, 급식 SOS 메모 등을 말합니다.',
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: 'terms-article-3',
          heading: '제3조 (약관의 게시와 변경)',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '제공자는 이 약관을 이용자가 쉽게 볼 수 있도록 서비스 안의 「약관 및 정책」 화면과 로그인 화면에 게시합니다. 약관은 로그인 없이 볼 수 있습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '제공자는 관련 법령을 위반하지 않는 범위에서 이 약관을 변경할 수 있습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '약관을 변경할 때에는 변경 내용과 시행일을 시행일 7일 전부터, 이용자에게 불리한 변경은 30일 전부터 서비스 안에 공지합니다. 이때 시행일까지 거부 의사를 밝히지 않고 서비스를 계속 이용하면 변경된 약관에 동의한 것으로 본다는 내용을 함께 알립니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '회원이 변경된 약관에 동의하지 않으면 이용 계약을 해지(탈퇴)할 수 있습니다. 시행일 이후에도 서비스를 계속 이용하면 변경된 약관에 동의한 것으로 봅니다.',
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: 'terms-article-4',
          heading: '제4조 (약관 외 준칙)',
          blocks: [
            {
              type: 'paragraph',
              content: [
                '이 약관에 정하지 않은 사항은 「개인정보 보호법」, 「정보통신망 이용촉진 및 정보보호 등에 관한 법률」 등 관련 법령과 상관례를 따릅니다.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'terms-chapter-2',
      heading: '제2장 이용 계약',
      blocks: [],
      subsections: [
        {
          id: 'terms-article-5',
          heading: '제5조 (이용 대상과 가입)',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '서비스는 ',
                        {
                          type: 'strong',
                          text: '만 18세 이상',
                        },
                        '인 사람만 가입할 수 있습니다. 회원은 가입할 때 만 18세 이상임을 확인하며, 제공자는 따로 나이를 인증하지 않습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '이용 계약은 이용자가 카카오 또는 네이버 계정으로 로그인하면서 이 약관과 개인정보 처리방침을 확인하고 동의한 때 성립합니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '카카오 계정과 네이버 계정은 서로 다른 계정으로 봅니다. 같은 사람이 두 방법으로 로그인하면 계정이 따로 만들어집니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '다음의 경우 제공자는 가입을 거절하거나 나중에 이용 계약을 해지할 수 있습니다.',
                      ],
                    },
                    {
                      type: 'list',
                      ordered: true,
                      items: [
                        {
                          blocks: [
                            {
                              type: 'paragraph',
                              content: [
                                '탈퇴한 날로부터 14일이 지나지 않은 같은 소셜 계정으로 다시 가입하려는 경우',
                              ],
                            },
                          ],
                        },
                        {
                          blocks: [
                            {
                              type: 'paragraph',
                              content: ['다른 사람의 계정을 도용한 경우'],
                            },
                          ],
                        },
                        {
                          blocks: [
                            {
                              type: 'paragraph',
                              content: ['만 18세 미만이거나 나이를 속여 가입한 경우'],
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: 'terms-article-6',
          heading: '제6조 (계정과 닉네임)',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '가입하면 닉네임이 자동으로 만들어지며, 회원은 「MY」에서 닉네임과 프로필 사진을 바꿀 수 있습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '닉네임은 2~10자의 한글, 영문, 숫자, 밑줄만 쓸 수 있으며 다른 회원과 겹칠 수 없습니다. 욕설, 다른 사람을 사칭하는 말, 제공자나 운영자로 오해할 수 있는 말은 쓸 수 없습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '회원은 자신의 소셜 계정과 로그인 상태를 스스로 관리해야 하며, 다른 사람이 자신의 계정을 쓰게 해서는 안 됩니다.',
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: 'terms-article-7',
          heading: '제7조 (탈퇴)',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: ['회원은 언제든지 「MY」에서 탈퇴할 수 있습니다.'],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '탈퇴하면 소셜 계정 정보, 닉네임, 프로필 사진, 활동 동네, 수호집사 승급 신청 내용은 바로 지워집니다. 자세한 처리는 개인정보 처리방침을 따릅니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        {
                          type: 'strong',
                          text: '탈퇴하더라도 다음 게시물은 서비스 운영을 위해 남습니다.',
                        },
                      ],
                    },
                    {
                      type: 'list',
                      ordered: true,
                      items: [
                        {
                          blocks: [
                            {
                              type: 'paragraph',
                              content: [
                                '회원이 만든 냥이 카드: 작성자가 「탈퇴한 사용자」로 표시되어 계속 공개됩니다. 탈퇴 전에 직접 지운 카드는 공개되지 않습니다.',
                              ],
                            },
                          ],
                        },
                        {
                          blocks: [
                            {
                              type: 'paragraph',
                              content: [
                                '밥자리: 공개되지 않도록 삭제 처리되지만, 다른 회원의 급식 SOS 기록과 연결된 과거 기록은 남습니다.',
                              ],
                            },
                          ],
                        },
                        {
                          blocks: [
                            {
                              type: 'paragraph',
                              content: ['지난 날짜의 급식 기록과 돌봄 메모, 급식 SOS 기록'],
                            },
                          ],
                        },
                      ],
                    },
                    {
                      type: 'paragraph',
                      content: [
                        {
                          type: 'strong',
                          text: '위 게시물은 따로 정한 보관 기한 없이 서비스를 운영하는 동안 보관됩니다.',
                        },
                        ' 냥이 카드를 공개하고 싶지 않으면 탈퇴하기 전에 지울 수 있으며, 지운 카드는 서비스 화면에 보이지 않지만 기록은 남습니다(제16조 제3항). 그 밖의 요청은 제25조의 이메일로 할 수 있습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '탈퇴 후 14일 동안은 같은 소셜 계정으로 다시 가입할 수 없습니다. 이를 위해 원래 계정 정보를 알아볼 수 없도록 바꾼 값만 14일 동안 보관합니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '탈퇴하면 진행 중인 급식 SOS는 다음과 같이 처리됩니다. 회원이 요청한 SOS는 마감되고, 회원이 수락한 SOS는 다른 수호집사가 다시 수락할 수 있는 상태로 돌아갑니다.',
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'terms-chapter-3',
      heading: '제3장 서비스',
      blocks: [],
      subsections: [
        {
          id: 'terms-article-8',
          heading: '제8조 (서비스 내용)',
          blocks: [
            {
              type: 'paragraph',
              content: ['제공자는 다음 서비스를 제공합니다.'],
            },
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '홈 지도: 냥이 카드가 등록된 위치 근처를 지도에 보여 줍니다(제15조의 흐린 위치). 비회원도 볼 수 있습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '냥이 도감: 회원이 고양이 사진을 올리면 AI가 고양이를 확인하고 이름, 모색, 귀 커팅 여부, 한 줄 안부 초안과 카드 배경을 만들어 냥이 카드를 발급합니다. 일부 카드는 무작위로 레어 카드가 됩니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: ['안부 챙기기: 회원이 다른 냥이 카드에 관심을 표시합니다.'],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '수호집사 기능: 밥자리 등록과 관리, 날짜별 급식 기록과 돌봄 메모, 급식 SOS 요청과 수락, 응급 제보 알림 수신',
                      ],
                    },
                    {
                      type: 'paragraph',
                      content: [
                        '회원은 냥이 카드를 만들 때 "아이가 다쳤거나 아파 보여요"를 체크해 응급 제보를 할 수 있으며, 이 경우 반경 3km 안의 수호집사에게 알림이 갑니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: ['알림: 서비스 안의 알림함과 웹 푸시'],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: ['공지사항과 서비스 점검 안내'],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: ['그 밖에 제공자가 정하는 서비스'],
                    },
                  ],
                },
              ],
            },
            {
              type: 'paragraph',
              content: ['서비스는 무료로 제공됩니다.'],
            },
          ],
        },
        {
          id: 'terms-article-8-2',
          heading: '제8조의2 (급식 SOS)',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '수호집사는 자신의 밥자리에 급식 SOS를 요청할 수 있습니다. 급식 날짜는 오늘부터 다음 주 일요일까지 고를 수 있으며, 시간대(오전 · 오후 · 저녁 · 상관없음)와 메모를 함께 적습니다. 밥자리마다 진행 중인 급식 SOS는 1건만 둘 수 있습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '밥자리 반경 3km 안에 활동 동네가 있는 수호집사가 요청을 보고 수락할 수 있으며, 먼저 수락한 1명이 맡습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '수락한 회원은 급식 날짜 자정 전까지 수락을 포기할 수 있으며, 포기하거나 이용이 정지되거나 탈퇴하면 요청이 다시 열립니다. 급식 완료는 급식 날짜 당일에만 표시할 수 있고, 그날 자정 전까지 취소할 수 있습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '급식 날짜 자정까지 완료되지 않은 요청은 만료됩니다. 요청한 회원이 마감하거나, 밥자리가 삭제되거나, 운영자가 조치하거나, 요청한 회원의 이용이 정지되면 요청은 마감됩니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '급식 SOS는 회원 사이의 약속이며, 제공자는 요청과 수락을 연결하는 기능만 제공합니다. 실제 급식과 그 결과에 대한 책임은 제17조와 제23조를 따릅니다.',
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: 'terms-article-8-3',
          heading: '제8조의3 (돌봄 일지)',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '수호집사는 자신의 밥자리마다 하루 1번 급식 기록을 남기고, 하루 1개의 돌봄 메모(200자 이내)를 쓸 수 있습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '급식 기록과 돌봄 메모는 그날(한국 시간) 안에만 남기거나 고칠 수 있으며, 자정이 지나면 고칠 수 없습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '다른 수호집사가 급식 SOS를 완료하면 그날의 급식 기록이 "이웃 급식"으로 남으며, 밥자리 작성자는 이 기록을 지울 수 없습니다. 작성자가 먼저 남긴 급식 기록이 있으면 그 기록이 유지됩니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '급식 기록과 돌봄 메모는 밥자리 작성자만 볼 수 있습니다. 다른 수호집사에게는 누적 급식 수만 보입니다.',
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: 'terms-article-9',
          heading: '제9조 (수호집사 승급)',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: ['집사는 다음 방법 중 하나로 수호집사가 될 수 있습니다.'],
                    },
                    {
                      type: 'list',
                      ordered: true,
                      items: [
                        {
                          blocks: [
                            {
                              type: 'paragraph',
                              content: ['수호집사에게 받은 초대 코드 입력'],
                            },
                          ],
                        },
                        {
                          blocks: [
                            {
                              type: 'paragraph',
                              content: [
                                '돌봄 활동 소개, 희망 동네, 증빙 사진을 제출하여 운영자의 심사를 받는 방법',
                              ],
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '승급을 신청하기 전에 서비스가 안내하는 이웃 돌봄 연대 안내를 확인해야 합니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '제공자는 제출된 증빙이 부족하거나 사실과 다르면 신청을 반려할 수 있습니다. 반려 사유는 알리지 않으며, 반려된 회원은 바로 다시 신청할 수 있습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '수호집사는 초대 코드를 최대 3개까지 발급받을 수 있습니다. 초대 코드를 사고팔거나 공개된 곳에 퍼뜨려서는 안 됩니다.',
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: 'terms-article-10',
          heading: '제10조 (AI 기능)',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '냥이 도감은 외부 AI 서비스를 이용해 사진을 분석하고 카드 배경을 만들며, 고양이 외의 배경을 지웁니다. 이를 위해 ',
                        {
                          type: 'strong',
                          text: '사진이 외부 업체(국외 포함)로 전송됩니다',
                        },
                        '(개인정보 처리방침 "처리 위탁"과 "국외 이전").',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '사진 속 고양이가 한 마리로 또렷하지 않거나 사람의 몸 일부라도 보이면 카드를 만들 수 없습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        'AI가 만든 이름, 모색, 귀 커팅 여부, 안부 문구는 초안이며 틀릴 수 있습니다. 회원은 카드를 발급하기 전에 내용을 확인하고 고칠 수 있습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '카드 배경은 AI가 만든 이미지이며, 실제 장소나 상황을 보여 주는 것이 아닙니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '제공자는 AI 결과의 정확성을 보증하지 않으며, AI 결과를 고양이의 건강, 중성화 여부 등을 판단하는 근거로 써서는 안 됩니다.',
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: 'terms-article-11',
          heading: '제11조 (알림)',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '제공자는 급식 SOS 진행, 승급 결과, 초대 코드 사용, 게시물 숨김과 해제 등 서비스 이용에 필요한 알림을 알림함으로 보냅니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '회원이 「MY」에서 알림 받기를 켜고 브라우저 알림을 허용하면 웹 푸시로도 받습니다. 언제든지 끌 수 있습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '공지사항은 웹 푸시로 알릴 수 있으며, 제공자는 광고성 정보를 보내지 않습니다.',
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: 'terms-article-12',
          heading: '제12조 (서비스 변경 · 점검 · 중단)',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '제공자는 운영상, 기술상 필요에 따라 서비스의 전부 또는 일부를 바꿀 수 있으며, 중요한 변경은 미리 공지합니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '제공자는 시스템 점검, 교체, 장애, 외부 서비스(소셜 로그인, 지도, AI 등)의 중단 등이 있으면 서비스를 일시 중단할 수 있습니다. 점검 중에는 점검 안내 화면이 보입니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '제공자가 서비스를 종료할 때에는 종료일 30일 전까지 공지하고, 종료 후 개인정보는 개인정보 처리방침에 따라 파기합니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '제공자가 바뀔 때(예: 길냥 팀에서 개인 운영자로)에는 바뀌기 30일 전까지 새 제공자의 이름과 연락처, 회원의 개인정보와 게시물이 새 제공자에게 넘어간다는 사실을 공지합니다. 넘어가기를 원하지 않는 회원은 그 전에 탈퇴할 수 있습니다.',
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: 'terms-article-13',
          heading: '제13조 (시험 운영)',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        {
                          type: 'strong',
                          text: '서비스는 정식 공개 서비스로 전환하기 전에 기능과 운영 방식을 점검하기 위해 시험 운영 중입니다.',
                        },
                        ' 시험 운영 중에도 제5조에 따라 누구나 가입할 수 있으며, 정식 공개 일정은 서비스 안에서 공지합니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '시험 운영 중에는 ',
                        {
                          type: 'strong',
                          text: '기능과 화면이 예고 없이 바뀔 수 있습니다.',
                        },
                        ' 다만 약관 변경(제3조)과 서비스 종료(제12조)는 정한 공지 기간을 지킵니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '시험 운영 기간에 만든 계정과 게시물은 정식 공개 후에도 그대로 유지됩니다.',
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'terms-chapter-4',
      heading: '제4장 게시물',
      blocks: [],
      subsections: [
        {
          id: 'terms-article-14',
          heading: '제14조 (게시물의 권리와 이용 허락)',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: ['게시물의 저작권은 그 게시물을 만든 회원에게 있습니다.'],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '회원은 제공자가 서비스를 운영하고 개선하는 데 필요한 범위에서 게시물을 무료로 쓸 수 있도록 허락합니다. 이 허락에는 다음이 포함됩니다.',
                      ],
                    },
                    {
                      type: 'list',
                      ordered: true,
                      items: [
                        {
                          blocks: [
                            {
                              type: 'paragraph',
                              content: [
                                '서비스 화면에 보여 주기 위한 복제, 크기 조정, 배경 제거 등 편집',
                              ],
                            },
                          ],
                        },
                        {
                          blocks: [
                            {
                              type: 'paragraph',
                              content: ['냥이 카드를 검색 엔진과 메신저 공유 미리보기에 노출'],
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '냥이 카드의 틀과 디자인(배치, 테두리, 글꼴 등)에 대한 권리는 제공자에게 있습니다. 회원의 사진에서 배경을 지운 고양이 이미지의 권리는 원래 사진과 같이 회원에게 있습니다. AI가 만든 카드 배경은 제공자나 회원 누구의 독점적인 권리도 보장되지 않으며, 같은 AI 서비스가 다른 사람에게 비슷한 이미지를 만들 수 있습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '회원은 자신이 권리를 가진 사진만 올려야 하며, 다른 사람의 저작권, 초상권 등을 침해해서는 안 됩니다.',
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: 'terms-article-15',
          heading: '제15조 (공개 범위)',
          blocks: [
            {
              type: 'table',
              headers: [['게시물'], ['볼 수 있는 사람']],
              rows: [
                [
                  ['냥이 카드 (배경을 지운 고양이 사진, 이름, 모색, 안부, 동네, 작성자 닉네임)'],
                  [
                    {
                      type: 'strong',
                      text: '누구나',
                    },
                    ' (비회원 포함, 검색 엔진 노출과 공유 가능). 지도에는 실제 위치가 아닌 ',
                    {
                      type: 'strong',
                      text: '약 500m 범위 안의 흐린 위치',
                    },
                    '가 표시됩니다',
                  ],
                ],
                [['냥이 카드의 원본 사진'], ['공개하지 않습니다']],
                [['냥이 카드의 정확한 위치'], ['작성자만 (작성자의 지도 핀도 흐린 위치로 표시)']],
                [
                  ['밥자리 (별칭, 메모, 사진, 지도 위치, 누적 급식 수)'],
                  ['작성자와 활동 동네 반경 3km 안의 수호집사, 운영자'],
                ],
                [['밥자리 상세 주소'], ['작성자와 운영자만']],
                [
                  ['급식 기록, 돌봄 메모'],
                  ['밥자리 작성자만 (다른 수호집사에게는 누적 급식 수만 보입니다)'],
                ],
                [
                  ['급식 SOS (날짜, 시간대, 메모, 요청자 닉네임)'],
                  ['요청자, 밥자리 반경 3km 안에 활동 동네가 있는 수호집사(수락한 회원 포함)'],
                ],
                [['승급 신청 내용'], ['신청자와 운영자만']],
              ],
            },
          ],
        },
        {
          id: 'terms-article-16',
          heading: '제16조 (게시물 관리)',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '운영자는 게시물이 다음에 해당하면 회원에게 미리 알리지 않고 숨길 수 있으며, 숨기거나 숨김을 풀면 작성자에게 알립니다.',
                      ],
                    },
                    {
                      type: 'list',
                      ordered: true,
                      items: [
                        {
                          blocks: [
                            {
                              type: 'paragraph',
                              content: ['제17조의 금지 행위에 해당하는 경우'],
                            },
                          ],
                        },
                        {
                          blocks: [
                            {
                              type: 'paragraph',
                              content: ['고양이와 관계없는 사진이나 글인 경우'],
                            },
                          ],
                        },
                        {
                          blocks: [
                            {
                              type: 'paragraph',
                              content: ['다른 사람의 권리를 침해하거나 법령을 위반하는 경우'],
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '정지된 회원의 게시물은 정지 기간 동안 공개되지 않으며, 정지가 풀리면 다시 공개됩니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '회원이 지운 냥이 카드와 밥자리는 서비스 화면에 보이지 않습니다. 다만 ',
                        {
                          type: 'strong',
                          text: '기록(사진, 내용, 위치)은 지워지지 않고 남으며',
                        },
                        ', 도감 번호는 다시 쓰지 않습니다. ',
                        {
                          type: 'strong',
                          text: '지운 냥이 카드의 사진은 이미 공유되거나 저장된 이미지 주소로는 계속 보일 수 있습니다.',
                        },
                        ' 지운 밥자리는 작성자 본인만 읽기 전용으로 볼 수 있습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '자신의 사진이나 개인정보가 담긴 게시물 등으로 권리를 침해당한 사람은 회원이 아니어도 제25조의 이메일로 게시물을 숨기거나 지워 달라고 요청할 수 있으며, 제공자는 확인한 뒤 조치하고 그 결과를 알립니다.',
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'terms-chapter-5',
      heading: '제5장 이용자의 의무와 이용 제한',
      blocks: [],
      subsections: [
        {
          id: 'terms-article-17',
          heading: '제17조 (이용자의 의무)',
          blocks: [
            {
              type: 'paragraph',
              content: ['회원은 다음 행위를 해서는 안 됩니다.'],
            },
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: ['다른 사람의 계정 도용이나 사칭'],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '사람의 얼굴이나 다른 사람을 알아볼 수 있는 정보가 담긴 사진, 다른 사람의 주소나 연락처 등 개인정보 게시',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '고양이 학대를 조장하거나 학대 장소를 알리는 등 동물에게 해가 될 수 있는 게시물',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '밥자리 위치 등 서비스에서 얻은 위치 정보를 고양이나 다른 회원에게 해를 끼치는 데 쓰는 행위',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '거짓 급식 SOS 요청, 수락 후 고의로 급식하지 않는 행위, 거짓 증빙으로 승급 신청',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: ['음란, 폭력, 혐오 표현 등 법령이나 공공질서에 어긋나는 게시물'],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '자동화된 방법으로 서비스에 접근하거나 데이터를 수집하는 행위, 서비스 운영을 방해하는 행위',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: ['영리 목적의 광고나 홍보'],
                    },
                  ],
                },
              ],
            },
            {
              type: 'paragraph',
              content: [
                '회원은 밥자리 운영과 급식 SOS 활동에서 주변 주민, 시설 관리자 등 다른 사람의 권리와 지역 규칙을 존중하고 급식 후 주변을 깨끗하게 해야 합니다. 서비스는 회원 사이의 돌봄 활동을 연결할 뿐이며, 실제 급식 활동에서 생기는 문제의 책임은 해당 회원에게 있습니다.',
              ],
            },
          ],
        },
        {
          id: 'terms-article-18',
          heading: '제18조 (이용 제한)',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '운영자는 회원이 제17조를 위반하면 다음과 같이 이용을 제한할 수 있습니다.',
                      ],
                    },
                    {
                      type: 'list',
                      ordered: true,
                      items: [
                        {
                          blocks: [
                            {
                              type: 'paragraph',
                              content: ['위반이 가벼우면 해당 게시물을 먼저 숨깁니다(제16조).'],
                            },
                          ],
                        },
                        {
                          blocks: [
                            {
                              type: 'paragraph',
                              content: [
                                '위반이 반복되거나, 다른 사람이나 고양이에게 해를 끼칠 수 있는 등 위반이 무거우면 ',
                                {
                                  type: 'strong',
                                  text: '미리 알리지 않고 계정을 정지합니다.',
                                },
                              ],
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        {
                          type: 'strong',
                          text: '정지는 기간을 정하지 않으며',
                        },
                        ', 운영자가 위반이 해소되었다고 판단하면 풀 수 있습니다. 정지 사유는 회원이 제5항에 따라 이의를 신청하면 알려 줍니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '정지된 회원은 로그인은 할 수 있지만 정지 안내 화면만 볼 수 있고, 로그아웃만 할 수 있습니다. 정지되어도 등급(집사, 수호집사)은 유지됩니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '계정이 정지되면 회원이 요청한 진행 중 급식 SOS는 마감되고, 회원이 수락한 급식 SOS는 다른 수호집사가 다시 수락할 수 있는 상태로 돌아갑니다. 정지된 수호집사가 발급한 초대 코드는 정지 기간 동안 쓸 수 없습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '회원은 정지에 이의가 있으면 제25조의 이메일로 이의를 신청할 수 있으며, 제공자는 신청을 받은 날부터 10일 이내에 답변합니다.',
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'terms-chapter-6',
      heading: '제6장 위치 정보',
      blocks: [],
      subsections: [
        {
          id: 'terms-article-19',
          heading: '제19조 (위치 정보의 이용 목적과 방법)',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: ['제공자는 다음 목적으로 위치 정보를 이용합니다.'],
                    },
                    {
                      type: 'table',
                      headers: [['위치 정보'], ['얻는 방법'], ['이용 목적']],
                      rows: [
                        [
                          ['활동 동네 (최대 2곳)'],
                          ['회원이 고른 행정동의 중심 좌표'],
                          ['반경 3km 안 밥자리 보기, 응급 제보 알림 받기'],
                        ],
                        [
                          ['밥자리 위치'],
                          ['회원이 지도를 움직여 고른 점 (활동 동네 반경 3km 안)'],
                          ['밥자리 관리, 주변 수호집사와 공유, 급식 SOS'],
                        ],
                        [
                          ['냥이 카드의 마주친 위치'],
                          ['회원이 지도를 움직여 고른 점'],
                          ['홈 지도 표시(흐린 위치), 카드의 동네 표시, 응급 제보 알림'],
                        ],
                        [
                          [
                            '기기의 현재 위치 (',
                            {
                              type: 'code',
                              text: '내 위치',
                            },
                            ')',
                          ],
                          ['회원이 허용한 경우 브라우저가 측정'],
                          ['지도를 현재 위치로 옮기거나 위치 선택의 처음 위치로 사용'],
                        ],
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '기기의 현재 위치는 회원이 브라우저에서 허용한 경우에만 쓰며, 허용하지 않아도 지도를 움직여 위치를 고를 수 있습니다. 기기의 현재 위치는 서버에 따로 저장하지 않습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '사진에 담긴 위치 정보(EXIF)는 사진을 올릴 때 지우며, 위치를 알아내는 데 쓰지 않습니다.',
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: 'terms-article-20',
          heading: '제20조 (위치 정보의 공유)',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '냥이 카드의 위치는 누구나 볼 수 있는 홈 지도와 고양이 상세에 표시됩니다. 이때 다른 사람에게는 ',
                        {
                          type: 'strong',
                          text: '정확한 위치 대신 약 500m 범위 안에서 흐리게 바꾼 위치',
                        },
                        '를 보여 주며, 정확한 위치는 작성자의 상세 화면에만 보입니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '밥자리의 위치는 작성자와 활동 동네 반경 3km 안의 수호집사, 운영자만 볼 수 있습니다. 상세 주소는 작성자와 운영자만 볼 수 있습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '회원이 응급 제보로 표시한 냥이 카드는 작성자를 뺀 반경 3km 안의 수호집사에게 알림으로 전달됩니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '제공자는 위 경우 외에는 위치 정보를 다른 사람에게 제공하지 않습니다. 다만 법령에 따라 요청이 있는 경우는 예외로 합니다.',
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: 'terms-article-21',
          heading: '제21조 (이용자의 권리)',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '회원은 활동 동네, 밥자리, 냥이 카드의 위치를 직접 바꿀 수 있고, 밥자리와 냥이 카드는 지울 수 있습니다. 다만 다음 제한이 있습니다.',
                      ],
                    },
                    {
                      type: 'list',
                      ordered: true,
                      items: [
                        {
                          blocks: [
                            {
                              type: 'paragraph',
                              content: [
                                '활동 동네는 동네마다 설정하거나 바꾼 뒤 14일 동안 바꿀 수 없습니다. 활동 동네는 바꿀 수만 있고 지울 수 없으며, 2곳을 정한 뒤에는 1곳으로 줄일 수 없습니다.',
                              ],
                            },
                          ],
                        },
                        {
                          blocks: [
                            {
                              type: 'paragraph',
                              content: [
                                '진행 중인 급식 SOS가 있는 밥자리는 위치를 바꿀 수 없습니다.',
                              ],
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '회원은 브라우저 설정에서 언제든지 현재 위치 사용 허용을 거둘 수 있습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '위치가 필요한 기능(밥자리, 활동 동네, 냥이 카드 등록)을 쓰지 않으면 위치 정보를 제공하지 않아도 되며, 그 밖의 기능은 그대로 이용할 수 있습니다.',
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: 'terms-article-22',
          heading: '제22조 (위치 정보의 보유와 파기)',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: ['활동 동네는 탈퇴하면 바로 지웁니다.'],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '밥자리와 냥이 카드의 위치는 해당 게시물이 남아 있는 동안 보관합니다(제7조 제3항). 지운 게시물과 탈퇴 뒤 남는 게시물의 위치도 따로 정한 기한 없이 보관합니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: ['자세한 보유 기간은 개인정보 처리방침을 따릅니다.'],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'terms-chapter-7',
      heading: '제7장 기타',
      blocks: [],
      subsections: [
        {
          id: 'terms-article-23',
          heading: '제23조 (책임의 제한)',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '제공자는 천재지변, 외부 서비스의 장애 등 제공자가 통제할 수 없는 사유로 서비스를 제공하지 못한 경우 책임을 지지 않습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '제공자는 회원이 올린 게시물의 정확성, 회원 사이의 급식 활동과 그 결과, AI 결과의 정확성에 대해 고의 또는 중대한 과실이 없으면 책임을 지지 않습니다.',
                      ],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '제공자는 무료로 제공하는 서비스에 대해 관련 법령에 특별한 규정이 없으면 손해배상 책임을 지지 않습니다. 다만 제공자의 고의 또는 중대한 과실로 생긴 손해는 그렇지 않습니다.',
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: 'terms-article-24',
          heading: '제24조 (분쟁 해결과 관할)',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: ['제공자와 회원은 분쟁이 생기면 먼저 성실히 협의하여 해결합니다.'],
                    },
                  ],
                },
                {
                  blocks: [
                    {
                      type: 'paragraph',
                      content: [
                        '협의로 해결되지 않은 소송은 민사소송법에 따른 관할 법원에 제기합니다.',
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: 'terms-article-25',
          heading: '제25조 (문의)',
          blocks: [
            {
              type: 'paragraph',
              content: [
                '서비스 이용 문의, 정지 이의 신청(제18조 제5항), 권리 침해 신고(제16조 제4항)와 개인정보 관련 요구는 서비스 전용 이메일 privacy@gilnyang.com으로 할 수 있습니다. 받은 메일은 개인정보 보호책임자에게 전달됩니다.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'terms-addendum',
      heading: '부칙',
      blocks: [
        {
          type: 'paragraph',
          content: ['이 약관은 2027년 1월 27일부터 시행합니다.'],
        },
      ],
    },
  ],
};
