import re

# Read the file
with open('engine/optimizer/optimizer.py', 'r') as f:
    content = f.read()

# Add helper function before generate_params_random
helper_function = '''
def normalize_range(value, default_range):
    """Convert single value to range, or return range as-is"""
    if isinstance(value, (list, tuple)) and len(value) == 2:
        return value
    elif isinstance(value, (int, float)):
        margin = max(2, int(value * 0.1)) if isinstance(value, int) else value * 0.1
        return [max(1 if isinstance(value, int) else 0.1, value - margin), value + margin]
    else:
        return default_range

'''

# Insert helper before generate_params_random
content = content.replace(
    'def generate_params_random(risk_profile="balanced", indicators=None):',
    helper_function + 'def generate_params_random(risk_profile="balanced", indicators=None):'
)

# Fix all random.randint calls with config.get
patterns = [
    (r'random\.randint\(\*(\w+_config)\.get\("(\w+)", (\[[^\]]+\])\)\)', 
     r'random.randint(*normalize_range(\1.get("\2"), \3))'),
    (r'random\.uniform\(\*(\w+_config)\.get\("(\w+)", (\[[^\]]+\])\)\)', 
     r'random.uniform(*normalize_range(\1.get("\2"), \3))'),
]

for pattern, replacement in patterns:
    content = re.sub(pattern, replacement, content)

# Write back
with open('engine/optimizer/optimizer.py', 'w') as f:
    f.write(content)

print("✅ Fixed!")
