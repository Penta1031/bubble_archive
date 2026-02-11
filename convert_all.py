import json
import re
import os

def convert_bubble(artist_prefix, txt_filename, output_json):
    messages = []
    
    if artist_prefix == "hs":
        pattern = re.compile(r'(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}[AP]M), (.*?) : (.*)')
    else:
        pattern = re.compile(r'(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}), (.*?) : (.*)')
    
    base_asset_path = os.path.join('public', 'assets')
    existing_files = []
    for sub in ['images', 'videos', 'audios']:
        p = os.path.join(base_asset_path, sub)
        if os.path.exists(p): existing_files.extend(os.listdir(p))
    
    # 자연어 정렬 (1, 2, 10 순서로 정렬하기 위함)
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
                date, time, sender, content = match.groups()
                msg_type = "text"
                matched_file = ""

                if any(x in content for x in ["(사진)", "/사진/"]): msg_type = "image"
                elif any(x in content for x in ["(동영상)", "/동영상/"]): msg_type = "video"
                elif any(x in content for x in ["(음성 메시지)", "(음성메시지)", "(음성)", "/음성/"]): msg_type = "audio"

                if msg_type != "text":
                    y, m, d = date.split('-')
                    if artist_prefix == "hs":
                        search_prefix = f"hs_{y}{m}{d}_"
                        # 자연어 정렬 적용
                        files_on_this_day = sorted([f for f in existing_files if f.startswith(search_prefix)], key=natural_sort_key)
                    else:
                        m_i, d_i = str(int(m)), str(int(d))
                        search_prefix = f"sh_{y}_{m_i}_{d_i}_"
                        keywords = ["사진"] if msg_type == "image" else ["영상", "음성"] if msg_type == "audio" else ["영상"]
                        files_on_this_day = sorted([f for f in existing_files if f.startswith(search_prefix) and any(kw in f for kw in keywords)], key=natural_sort_key)
                    
                    count = media_usage_count.get(date, 0)
                    if count < len(files_on_this_day):
                        matched_file = files_on_this_day[count]
                        media_usage_count[date] = count + 1

                messages.append({
                    "date": f"{date} {time}",
                    "sender": sender,
                    "content": content,
                    "type": msg_type,
                    "fileName": matched_file
                })

    output_path = os.path.join('public', 'assets', 'data', output_json)
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(messages, f, ensure_ascii=False, indent=2)
    print(f"✅ {output_json} 완료! ({sum(1 for m in messages if m['fileName'])}개 매칭)")

convert_bubble("hs", "회승버블.txt", "hs_data.json")
convert_bubble("sh", "승협버블.txt", "sh_data.json")