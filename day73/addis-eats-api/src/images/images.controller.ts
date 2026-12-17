import {
  Controller,
  HttpStatus,
  Param,
  ParseFilePipeBuilder,
  ParseIntPipe,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import type { AuthUser } from '../auth/jwt.strategy';
import { Roles } from '../common/decorators/roles.decorator';
import { ImageTargetGuard } from './guards/image-target.guard';
import { ImageTarget } from './image-target.decorator';
import { ImagesService } from './images.service';

interface UploadedImage {
  buffer: Buffer;
}

const IMAGE_MAX_BYTES = 2 * 1024 * 1024;

const imageFile = () =>
  new ParseFilePipeBuilder()
    .addFileTypeValidator({ fileType: /^image\/(jpeg|png|webp)$/ })
    .addMaxSizeValidator({ maxSize: IMAGE_MAX_BYTES })
    .build({
      errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      fileIsRequired: true,
    });

const uploadInterceptor = FileInterceptor('file', {
  limits: { fileSize: IMAGE_MAX_BYTES },
});

const fileBody = {
  schema: {
    type: 'object',
    properties: { file: { type: 'string', format: 'binary' } },
    required: ['file'],
  },
};

@ApiTags('images')
@ApiBearerAuth('bearer')
@Controller()
export class ImagesController {
  constructor(private readonly images: ImagesService) {}

  @ApiOperation({
    summary: 'Upload an image for a restaurant (2 MB, JPEG, PNG or WebP)',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody(fileBody)
  @ApiResponse({
    status: 201,
    description: 'Stored as a 1200x800 image and a 320x240 thumbnail',
  })
  @ApiResponse({ status: 400, description: 'No file sent' })
  @ApiResponse({
    status: 401,
    description: 'Missing, expired or tampered access token',
  })
  @ApiResponse({
    status: 403,
    description: 'Restaurant owner of a different restaurant',
  })
  @ApiResponse({ status: 404, description: 'Restaurant does not exist' })
  @ApiResponse({ status: 413, description: 'File larger than 2 MB' })
  @ApiResponse({
    status: 422,
    description: 'File is not an image, or cannot be decoded',
  })
  @Roles('restaurant', 'staff')
  @ImageTarget('restaurant')
  @UseGuards(ImageTargetGuard)
  @UseInterceptors(uploadInterceptor)
  @Post('restaurants/:id/image')
  restaurantImage(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request & { user: AuthUser },
    @UploadedFile(imageFile()) file: UploadedImage,
  ) {
    return this.images.upload('restaurant', id, req.user, file.buffer);
  }

  @ApiOperation({
    summary: 'Upload an image for a dish (2 MB, JPEG, PNG or WebP)',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody(fileBody)
  @ApiResponse({
    status: 201,
    description: 'Stored as a 1200x800 image and a 320x240 thumbnail',
  })
  @ApiResponse({ status: 400, description: 'No file sent' })
  @ApiResponse({
    status: 401,
    description: 'Missing, expired or tampered access token',
  })
  @ApiResponse({
    status: 403,
    description: 'Dish belongs to a different restaurant',
  })
  @ApiResponse({ status: 404, description: 'Dish does not exist' })
  @ApiResponse({ status: 413, description: 'File larger than 2 MB' })
  @ApiResponse({
    status: 422,
    description: 'File is not an image, or cannot be decoded',
  })
  @Roles('restaurant', 'staff')
  @ImageTarget('dish')
  @UseGuards(ImageTargetGuard)
  @UseInterceptors(uploadInterceptor)
  @Post('dishes/:id/image')
  dishImage(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request & { user: AuthUser },
    @UploadedFile(imageFile()) file: UploadedImage,
  ) {
    return this.images.upload('dish', id, req.user, file.buffer);
  }
}
