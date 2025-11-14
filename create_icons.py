from PIL import Image, ImageDraw, ImageFont
import os

# 아이콘 디렉토리
icon_dir = '/home/claude/my-tab-manager/icons'

# 다양한 크기의 아이콘 생성
sizes = [16, 48, 128]

for size in sizes:
    # 이미지 생성
    img = Image.new('RGB', (size, size), color='#667eea')
    draw = ImageDraw.Draw(img)
    
    # 원 그리기 (탭 표현)
    margin = size // 8
    circle_size = size - margin * 2
    
    # 배경 원
    draw.ellipse([margin, margin, margin + circle_size, margin + circle_size], 
                 fill='#764ba2', outline='white', width=max(1, size//32))
    
    # 작은 사각형들 (탭 표현)
    rect_margin = size // 4
    rect_size = size // 3
    
    # 흰색 사각형 그리기
    draw.rectangle([rect_margin, rect_margin, 
                   rect_margin + rect_size, rect_margin + rect_size//3], 
                  fill='white')
    
    draw.rectangle([rect_margin, rect_margin + rect_size//2, 
                   rect_margin + rect_size, rect_margin + rect_size//2 + rect_size//3], 
                  fill='white')
    
    # 저장
    img.save(os.path.join(icon_dir, f'icon{size}.png'))
    print(f'Created icon{size}.png')

print('All icons created successfully!')
