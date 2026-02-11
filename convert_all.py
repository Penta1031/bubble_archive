import json
import re
import os

def convert_bubble(artist_prefix, txt_filename, output_json):
    messages = []
    
    # 정규표현식: 날짜와 시간, 발신자, 내용 추출
    if artist_prefix == "hs":
        pattern = re.compile(r'(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}[AP]M), (.*?) : (.*)')
    else:
        pattern = re.compile(r'(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}), (.*?) : (.*)')
    
    # 에셋 파일 목록 미리 불러오기 (이미지, 영상, 음성 폴더 통합)
    base_asset_path = os.path.join('public', 'assets')
    existing_files = []
    for sub in ['images', 'videos', 'audios']:
        p = os.path.join(base_asset_path, sub)
        if os.path.exists(p):
            existing_files.extend(os.listdir(p))
    
    # 자연어 정렬 (1, 2, 10 순서로 정렬)
    def natural_sort_key(s):
        return [int(text) if text.isdigit() else text.lower() for text in re.split('([0-9]+)', s)]

    media_usage_count = {}

    if not os.path.exists(txt_filename):
        print(f"❌ 파일을 찾을 수 없음: {txt_filename}")
        return

    with open(txt_filename, 'r', encoding='utf-8-sig') as f:
        for line in f:
            match = pattern.match(line.strip())
            if match:
                date_str, time, sender, content = match.groups()
                content = content.strip()
                
                msg_type = "text"
                matched_file = ""

                # 1. 메시지 타입 판별
                if "(사진)" in content or "/사진/" in content:
                    msg_type = "image"
                elif any(kw in content for kw in ["(영상)", "(동영상)", "/영상/", "/동영상/"]):
                    msg_type = "video"
                elif any(kw in content for kw in ["(음성)", "(음성 메시지)", "(음성메시지)", "/음성/"]):
                    # 회승(hs)은 요청대로 기존 로직 유지
                    msg_type = "video" if artist_prefix == "hs" else "audio"
                
                # 2. 파일 매칭 로직
                if msg_type != "text":
                    y, m, d = date_str.split('-')
                    
                    if artist_prefix == "hs":
                        # [회승 로직 유지] 언더바(_) 포함 접두사
                        search_prefix = f"hs_{y}{m}{d}_"
                        files_on_this_day = sorted(
                            [f for f in existing_files if f.startswith(search_prefix)], 
                            key=natural_sort_key
                        )
                    else:
                        # [승협 로직 강화] 0이 있거나 없는 날짜 패턴 모두 대응
                        m_i, d_i = str(int(m)), str(int(d)) # 11, 6
                        m_z, d_z = f"{int(m):02d}", f"{int(d):02d}" # 11, 06
                        
                        # 가능한 접두사 후보 (sh_2020_11_6 또는 sh_2020_11_06)
                        prefixes = [f"sh_{y}_{m_i}_{d_i}", f"sh_{y}_{m_z}_{d_z}"]
                        
                        # 승협 타입별 키워드
                        if msg_type == "image":
                            keywords = ["사진"]
                        elif msg_type == "audio":
                            keywords = ["음성", "영상"] # 음성 파일이 영상 폴더에 있을 경우 대비
                        else:
                            keywords = ["영상"]
                            
                        # 파일 찾기: 접두사로 시작하고 해당 키워드가 포함된 파일
                        files_on_this_day = sorted(
                            [f for f in existing_files if any(f.startswith(p) for p in prefixes) and any(kw in f for kw in keywords)], 
                            key=natural_sort_key
                        )
                    
                    # 해당 날짜에 사용된 미디어 순서에 따라 파일 할당
                    count = media_usage_count.get(date_str, 0)
                    if count < len(files_on_this_day):
                        matched_file = files_on_this_day[count]
                        media_usage_count[date_str] = count + 1

                messages.append({
                    "date": f"{date_str} {time}",
                    "sender": sender,
                    "content": content,
                    "type": msg_type,
                    "fileName": matched_file
                })

    # JSON 저장
    output_path = os.path.join('public', 'assets', 'data', output_json)
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(messages, f, ensure_ascii=False, indent=2)
    print(f"✅ {output_json} 완료! (매칭된 파일: {sum(1 for m in messages if m['fileName'])}개)")

if __name__ == "__main__":
    convert_bubble("hs", "회승버블.txt", "hs_data.json")
    convert_bubble("sh", "승협버블.txt", "sh_data.json")