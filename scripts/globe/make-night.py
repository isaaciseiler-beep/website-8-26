"""Keep only the city lights from NASA's night map, as one gray channel. The globe adds their color.

Usage: python3 make-night.py <public/images/globe/> <earth-night.jpg from npm three-globe>
"""
import sys
import numpy as np
from PIL import Image
out=sys.argv[1]
x=np.asarray(Image.open(sys.argv[2]).convert('RGB'),np.float32)/255
# The land and ice in the source are blue, so whatever is warmer than blue is a light.
light=np.clip((x[...,0]-x[...,2]*.62-.045)/.62,0,1)
im=Image.fromarray((light**.8*255+.5).astype(np.uint8))
im.save(out+'nasa-lights-4k.jpg',quality=84,optimize=True,progressive=True)
im.resize((2048,1024),Image.LANCZOS).save(out+'nasa-lights-2k.jpg',quality=86,optimize=True,progressive=True)
