// 담당: E — 어드민 첫 메뉴로 이동
import { redirect } from 'next/navigation';

export default function AdminHome() {
  redirect('/guardian-applications');
}
